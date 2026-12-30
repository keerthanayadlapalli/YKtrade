import express from "express";
import { prisma } from "./db.ts";
import bcrypt from "bcrypt";
import { createToken, requireAuth } from "./auth.ts";
import { randomBytes ,randomInt, randomUUID } from "node:crypto";
import { sendVerificationEmail } from "./mailer.ts";
import { sendSms } from "./sms.ts";
import cookieParser from "cookie-parser";
import { githubLoginUrl,exchangeCodeForToken, getGithubUser } from "./github.ts";
import { googleLoginUrl,getGoogleUser } from "./google.ts";
import { getBook, loadBook,inOrder } from "./books.ts";
import type { Prisma } from "./generated/prisma/client.ts";
import {initialMargin, pnl} from "./trading.ts";
import { applyFill } from "./positions.ts";
import { getPrice, startPriceFeed } from "./prices.ts";
import { startLiquidator } from "./liquidator.ts";
import { liqPrice } from "./liquidation.ts";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cookieParser());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// new routes go here
app.get("/markets", async (req, res) => {
  const markets = await prisma.market.findMany();
  res.json(markets);
});

app.get("/markets/:symbol", async (req, res) => {
  const market = await prisma.market.findUnique({
    where: { symbol: req.params.symbol },
  });

  if (!market) {
    res.status(404).json({ error: "Market not found" });
    return;
  }

  res.json(market);
});
app.get("/prices/:symbol", (req, res) => {
  const price = getPrice(req.params.symbol);
  if (price === undefined) {
    res.status(503).json({ error: "No live price right now" });
    return;
  }
  res.json({ symbol: req.params.symbol, markPrice: price });
});
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post("/auth/signup", async(req,res)=>{
  const {username,email,password} = req.body ?? {};

  if(typeof username !== "string" || username.length < 3){
    res.status(400).json({error:"username must be atleast 3 characters"});
    return;
  }
  if(typeof email !== "string" || !EMAIL_PATTERN.test(email)){
    res.status(400).json({error:"Invalid email address"});
    return;
  }
  if(typeof password !== "string" || password.length <8){
    res.status(400).json({error:"password must be at least 8 characters"});
    return;
  }
  const cleanEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findFirst({
    where: {OR:[{username}, {email: cleanEmail}]}});
  if(existing){
    res.status(409).json({error:"Username or email already taken"});
    return;
  }
  const passwordHash = await bcrypt.hash(password,10);
  const user = await prisma.user.create({
    data: {username,email: cleanEmail,passwordHash},
  });
    const token = randomBytes(32).toString("hex");
  await prisma.emailVerification.create({
    data: {
      token,
      userId: user.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });
  await sendVerificationEmail(cleanEmail, `${process.env.APP_URL}/auth/verify-email?token=${token}`);
  res.status(201).json({id:user.id,username: user.username, email:user.email});
})
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;

app.post("/auth/otp/request", async (req, res) => {
  const { phone } = req.body ?? {};

  if (typeof phone !== "string" || !PHONE_PATTERN.test(phone)) {
    res.status(400).json({ error: "phone must look like +919876543210" });
    return;
  }

  const recent = await prisma.otpCode.findFirst({
    where: { phone, createdAt: { gt: new Date(Date.now() - 60 * 1000) } },
  });
  if (recent) {
    res.status(429).json({ error: "Please wait a minute before asking for a new code" });
    return;
  }

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  await prisma.otpCode.create({
    data: {
      phone,
      codeHash: await bcrypt.hash(code, 10),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    },
  });
  sendSms(phone, `Your YKtrade code is ${code}. It expires in 5 minutes.`);

  res.json({ message: "Code sent" });
});
app.post("/auth/otp/verify", async (req, res) => {
  const { phone, code } = req.body ?? {};

  if (typeof phone !== "string" || typeof code !== "string") {
    res.status(400).json({ error: "phone and code are required" });
    return;
  }

  const otp = await prisma.otpCode.findFirst({
    where: { phone },
    orderBy: { createdAt: "desc" },
  });
  if (!otp || otp.expiresAt < new Date()) {
    res.status(400).json({ error: "Code is invalid or expired. Ask for a new one" });
    return;
  }

  const claimed = await prisma.otpCode.updateMany({
    where: { id: otp.id, attempts: { lt: 5 } },
    data: { attempts: { increment: 1 } },
  });
  if (claimed.count === 0) {
    res.status(400).json({ error: "Too many wrong attempts. Ask for a new code" });
    return;
  }

  if (!(await bcrypt.compare(code, otp.codeHash))) {
    res.status(400).json({ error: "Wrong code" });
    return;
  }

  await prisma.otpCode.deleteMany({ where: { phone } });

  let user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    user = await prisma.user.create({ data: { phone } });
  }

  res.json({ token: createToken(user.id) });
});
async function findOrCreateOAuthUser(provider: string, providerUserId: string, email: string | null) {
  const account = await prisma.oAuthAccount.findUnique({
    where: { provider_providerUserId: { provider, providerUserId } },
  });
  if (account) return account.userId;

  const sameEmail = email ? await prisma.user.findUnique({ where: { email } }) : null;
  let userId: string;
  if (sameEmail && sameEmail.emailVerified) {
    userId = sameEmail.id;
  } else {
    const user = await prisma.user.create({
      data: sameEmail ? {} : { email, emailVerified: email !== null },
    });
    userId = user.id;
  }
  await prisma.oAuthAccount.create({ data: { provider, providerUserId, userId } });
  return userId;
}
app.get("/auth/github", (req, res) => {
  const state = randomBytes(16).toString("hex");
  res.cookie("oauth_state", state,
     { httpOnly: true, 
      maxAge: 10 * 60 * 1000, 
      sameSite: "lax" 
    });
  res.redirect(githubLoginUrl(state));
});
app.get("/auth/github/callback", async (req, res) => {
  const { code, state } = req.query;
  if (typeof code !== "string" || typeof state !== "string" || state !== req.cookies.oauth_state) {
    res.status(400).json({ error: "Invalid login attempt. Please try again" });
    return;
  }
  res.clearCookie("oauth_state");

  const accessToken = await exchangeCodeForToken(code);
  if (!accessToken) {
    res.status(400).json({ error: "GitHub login failed. Please try again" });
    return;
  }
  const github = await getGithubUser(accessToken);

  const account = await prisma.oAuthAccount.findUnique({
    where: { provider_providerUserId: { provider: "github", providerUserId: github.id } },
  });

  let userId: string;
  if (account) {
    userId = account.userId;
  } else {
    const sameEmail = github.email
      ? await prisma.user.findUnique({ where: { email: github.email } })
      : null;

    if (sameEmail && sameEmail.emailVerified) {
      userId = sameEmail.id;
    } else {
      const user = await prisma.user.create({
        data: sameEmail ? {} : { email: github.email, emailVerified: github.email !== null },
      });
      userId = user.id;
    }
    await prisma.oAuthAccount.create({
      data: { provider: "github", providerUserId: github.id, userId },
    });
  }

  res.redirect(`${process.env.FRONTEND_URL}/#token=${createToken(userId)}`);
});
app.get("/auth/google", (req, res) => {
  const state = randomBytes(16).toString("hex");
  res.cookie("oauth_state", state,
     { httpOnly: true, 
      maxAge: 10 * 60 * 1000, 
      sameSite: "lax" 
    });
  res.redirect(googleLoginUrl(state));
});
app.get("/auth/google/callback", async (req, res) => {
  const { code, state } = req.query;
  if (typeof code !== "string" || typeof state !== "string" || state !== req.cookies.oauth_state) {
    res.status(400).json({ error: "Invalid login attempt. Please try again" });
    return;
  }
  res.clearCookie("oauth_state");

  const google = await getGoogleUser(code);
  if (!google) {
    res.status(400).json({ error: "Google login failed. Please try again" });
    return;
  }

  const userId = await findOrCreateOAuthUser("google", google.id, google.email);
  res.redirect(`${process.env.FRONTEND_URL}/#token=${createToken(userId)}`);
});
app.post("/auth/login", async(req,res)=>{
  const {login,password} = req.body ??{};
  if(typeof login !== "string" || typeof password !== "string"){
    res.status(400).json({error: "login and password are required"});
    return;
  }

  const user = await prisma.user.findFirst({
    where:{OR:[{username: login}, {email: login.trim().toLowerCase()}]}}
  );
  if(!user || !user.passwordHash || !(await bcrypt.compare(password,user.passwordHash))){
    res.status(401).json({error: "Invalid login or password"});
    return;
  }
  res.json({token: createToken(user.id)});
})
app.post("/auth/logout", requireAuth, async (req, res) => {
  await prisma.revokedToken.create({
    data: {
      tokenId: res.locals.tokenId,
      expiresAt: res.locals.tokenExpiresAt,
    },
  });
  res.json({ message: "Logged out" });
});
async function addFill(tx: Prisma.TransactionClient, orderId: string, qty: number) {
  const order = await tx.order.update({
    where: { id: orderId },
    data: { filledQty: { increment: qty } },
  });
  if (order.filledQty >= order.qty - 1e-9) {
    await tx.order.update({ where: { id: orderId }, data: { status: "filled" } });
  }
  return order;
}
type FilledOrder = Awaited<ReturnType<typeof addFill>>;

async function updatePosition(tx: Prisma.TransactionClient, order: FilledOrder, qty: number, price: number) {
  const key = { userId: order.userId, marketSymbol: order.marketSymbol };
  const pos = await tx.position.findUnique({ where: { userId_marketSymbol: key } });

  const r = applyFill(pos, {
    side: order.side,
    qty,
    price,
    margin: initialMargin(qty, order.price, order.leverage),
  });

  if (r.position) {
    const data = { side: r.position.side, qty: r.position.qty, entryPrice: r.position.entryPrice, margin: r.position.margin };
    await tx.position.upsert({
      where: { userId_marketSymbol: key },
      create: { ...key, ...data },
      update: data,
    });
  } else if (pos) {
    await tx.position.delete({ where: { id: pos.id } });
  }

  if (r.released !== 0 || r.realizedPnl !== 0) {
    await tx.user.update({
      where: { id: order.userId },
      data: {
        balance: { increment: r.released + r.realizedPnl },
        locked: { decrement: r.released },
      },
    });
  }
}
app.post("/orders",requireAuth, async (req, res) => {
  const { market, side, qty, price, leverage} = req.body ?? {};

  if (typeof market !== "string") {
    res.status(400).json({ error: "market is required" });
    return;
  }
  const found = await prisma.market.findUnique({ where: { symbol: market } });
  if (!found) {
    res.status(400).json({ error: "Unknown market" });
    return;
  }
  if (side !== "buy" && side !== "sell") {
    res.status(400).json({ error: "side must be buy or sell" });
    return;
  }
  if (typeof qty !== "number" || qty <= 0) {
    res.status(400).json({ error: "qty must be a positive number" });
    return;
  }
    if (typeof price !== "number" || price <= 0) {
    res.status(400).json({ error: "price must be a positive number" });
    return;
  }
  if (!Number.isInteger(leverage) || leverage<1 || leverage> found.maxLeverage){
    res.status(400).json({ error: `leverage must be a whole number between 1 and ${found.maxLeverage}` });
    return;
  }
    const mark = getPrice(market);
  if (mark === undefined) {
    res.status(503).json({ error: "No live price right now, try again" });
    return;
  }
  if (Math.abs(price - mark) / mark > 0.1) {
    res.status(400).json({ error: `price must be within 10% of the mark price (${mark.toFixed(2)})` });
    return;
  }
  const margin = initialMargin(qty,price,leverage);

  const userId = res.locals.userId;

  const result = await inOrder(market,async()=>{
    const orderId = randomUUID();
  
    try{
      return await prisma.$transaction(async(tx)=>{
        const {count} = await tx.user.updateMany({
          where: {id:userId, balance:{gte:margin}},
          data: {balance:{decrement:margin}, locked:{increment:margin}},
        }); 
        if(count === 0){
          throw new Error("Not enough balance");
        }
          const fills = getBook(market).place({
            id: orderId,
            userId,
            side,
            price,
            qty
          });
        await tx.order.create({
          data: {
           id: orderId,
            userId,
            marketSymbol: market,
            side,
            qty,
            price,
            leverage
          },
        });
      for (const fill of fills) {
      await tx.trade.create({
        data: {
          marketSymbol: market,
          price: fill.price,
          qty: fill.qty,
          makerOrderId: fill.makerOrderId,
          takerOrderId: fill.takerOrderId,
        },
      });
      const maker = await addFill(tx, fill.makerOrderId, fill.qty);
      const taker = await addFill(tx, fill.takerOrderId, fill.qty);
      await updatePosition(tx, maker, fill.qty, fill.price);
      await updatePosition(tx, taker, fill.qty, fill.price);
    }
      const saved = await tx.order.findUniqueOrThrow({ 
        where: { id: orderId } 
      });
      return {...saved,fills};
      });
    }
    catch(err){
      if(err instanceof Error && err.message === "Not enough balance") return null;
      await loadBook(market);
      throw err;
    }
  });
  if (!result) {
    res.status(400).json({ error: "Not enough balance" });
    return;
  }
  res.status(201).json(result);
});
  
app.get("/orderbook/:symbol", async (req, res) => {
  const market = await prisma.market.findUnique({ where: { symbol: req.params.symbol } });
  if (!market) {
    res.status(404).json({ error: "Unknown market" });
    return;
  }
  const book = getBook(market.symbol);
  res.json({
    symbol: market.symbol,
    bestBid: book.bestBid(),
    bestAsk: book.bestAsk(),
    spread: book.spread(),
    ...book.depth(),
  });
});
app.delete("/orders/:id", requireAuth, async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: String(req.params.id), userId: res.locals.userId},
  });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
   const cancelled = await inOrder(order.marketSymbol, async () => {
        const count = await prisma.$transaction(async (tx) => {
      const current = await tx.order.findUniqueOrThrow({ where: { id: order.id } });
      const { count } = await tx.order.updateMany({
        where: { id: order.id, status: "open" },
        data: { status: "cancelled" },
      });
      if (count === 1) {
        const unlock = initialMargin(current.qty - current.filledQty, current.price, current.leverage);
        await tx.user.update({
          where: { id: current.userId },
          data: { balance: { increment: unlock }, locked: { decrement: unlock } },
        });
      }
      return count;
    });
    if (count === 1) getBook(order.marketSymbol).cancel(order.id);
    return count === 1;
  });

  if (!cancelled) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json({ message: "Order cancelled" });
});

app.get("/trades/:symbol", async (req, res) => {
  const trades = await prisma.trade.findMany({
    where: { marketSymbol: req.params.symbol },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  res.json(trades);
});
app.get("/orders",requireAuth, async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: res.locals.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json(orders);
});
app.post("/deposit", requireAuth, async(req,res)=>{
  const {amount} = req.body;

  if(typeof amount !== "number" || amount<=0 || amount > 100000){
    res.status(400).json({error:"amount must be a number between 0 and 100000"});
    return;
  }
  const user = await prisma.user.update({
    where: {id: res.locals.userId},
    data: {balance: {increment:amount}},
    select:{balance:true, locked: true},
  });
  res.json(user);
});
app.get("/balance", requireAuth,async (req,res)=>{
  const user = await prisma.user.findUniqueOrThrow({
    where: {id: res.locals.userId},
    select: {balance:true, locked: true},
  });
  res.json(user);
})
app.get("/positions", requireAuth, async (req, res) => {
  const positions = await prisma.position.findMany({
    where: { userId: res.locals.userId },
    include: { market: true },
  });

  const result = [];
  for (const p of positions) {
    const markPrice = getPrice(p.marketSymbol) ?? p.entryPrice;
    const direction = p.side === "buy" ? "long" : "short";
    result.push({
      market: p.marketSymbol,
      side: direction,
      qty: p.qty,
      entryPrice: p.entryPrice,
      markPrice,
      margin: p.margin,
      unrealizedPnl: pnl(direction, p.qty, p.entryPrice, markPrice),
      liquidationPrice: liqPrice(p, p.market.maintenanceRate),
    });
  }
  res.json(result);
});
app.get("/auth/verify-email", async (req, res) => {
  const { token } = req.query;

  if (typeof token !== "string") {
    res.status(400).json({ error: "token is required" });
    return;
  }

  const record = await prisma.emailVerification.findUnique({ where: { token } });
  if (!record || record.expiresAt < new Date()) {
    res.status(400).json({ error: "This link is invalid or has expired" });
    return;
  }

  await prisma.user.update({
    where: { id: record.userId },
    data: { emailVerified: true },
  });
  await prisma.emailVerification.delete({ where: { token } });

  res.json({ message: "Email verified" });
});
const savedOrders = await prisma.order.findMany({ 
  where: { status: "open" },
  orderBy: { createdAt: "asc" } 
});
for (const order of savedOrders) {
  getBook(order.marketSymbol).add({
    id: order.id,
    userId: order.userId,
    side: order.side,
    price: order.price,
    qty: order.qty - order.filledQty,
  });
}
let loaded = 0;
const symbols: string[] = [];
for (const market of await prisma.market.findMany()) {
  loaded += await loadBook(market.symbol);
  symbols.push(market.symbol);
}
console.log(`Loaded ${loaded} orders into the order books`);
startPriceFeed(symbols);
startLiquidator();
app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});
