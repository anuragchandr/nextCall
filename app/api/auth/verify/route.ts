import { connect } from "@/dbConfig/db-config";
import User from "@/models/userModel";

import {  NextResponse } from "next/server";

connect();

export async function POST(req:Request) {
    const {token,email} = await req.json();

    const user = await User.findOne({
        email
    })
    

    if(!user){
        return NextResponse.json(
            {error:"user missing"},
            {status:404}
        )
    }
    if(user.verifyToken!=token){
        return NextResponse.json(
            {error:"Invalid token"},
            {status:501}
        )
    }
    user.isVerified = true;
  user.verifyToken = undefined;
  user.verifyTokenExpiry = undefined;
  await user.save();

  return NextResponse.json({ success: true });
}