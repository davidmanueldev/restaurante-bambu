import {authOptions} from "@/app/api/auth/[...nextauth]/route";
import {REWARDS_CATALOG} from "@/libs/rewards";
import {RewardRedemption} from "@/models/RewardRedemption";
import {UserInfo} from "@/models/UserInfo";
import mongoose from "mongoose";
import {getServerSession} from "next-auth";

export async function GET() {
  await mongoose.connect(process.env.MONGO_URL);

  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return Response.json({error: "No autenticado"}, {status: 401});
  }

  const [userInfo, redemptions] = await Promise.all([
    UserInfo.findOne({email: userEmail}).lean(),
    RewardRedemption.find({userEmail}).sort({createdAt: -1}).limit(20).lean(),
  ]);

  return Response.json({
    points: userInfo?.points || 0,
    admin: Boolean(userInfo?.admin),
    catalog: REWARDS_CATALOG,
    redemptions,
  });
}

export async function POST(req) {
  await mongoose.connect(process.env.MONGO_URL);

  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email;
  if (!userEmail) {
    return Response.json({error: "No autenticado"}, {status: 401});
  }

  const {rewardId} = await req.json();
  const reward = REWARDS_CATALOG.find(r => r.id === Number(rewardId));
  if (!reward) {
    return Response.json({error: "Premio no válido"}, {status: 400});
  }

  const updatedUser = await UserInfo.findOneAndUpdate(
    {email: userEmail, points: {$gte: reward.points}},
    {$inc: {points: -reward.points}},
    {new: true}
  ).lean();

  if (!updatedUser) {
    return Response.json({error: "Puntos insuficientes"}, {status: 400});
  }

  const code = `BMB-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now().toString().slice(-3)}`;

  const redemption = await RewardRedemption.create({
    userEmail,
    rewardId: reward.id,
    rewardName: reward.name,
    pointsSpent: reward.points,
    code,
    status: 'PENDING',
  });

  return Response.json({
    points: updatedUser.points,
    redemption,
  }, {status: 201});
}
