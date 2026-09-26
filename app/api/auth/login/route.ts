import {connect} from "@/dbConfig/db-config";
import User from "@/models/userModel"
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

connect()

export async function POST(request:NextRequest) {
    try{
        const reqBody = await request.json()
        const {email, password} = reqBody
        console.log(reqBody)

        const user = await User.findOne({email})
        if(!user) {
            return NextResponse.json({error:"User not found"},
                {status:404}
            )
        }
        
        const isPasswordCorrect = await bcrypt.compare(password, user.password)
        if(!isPasswordCorrect) {
            return NextResponse.json({error:"Invalid credentials"},
                {status:401}
            )
        }
        const isVerified = await user.isVerified;
        if(!isVerified) {
            return NextResponse.json({error:"User not verified"},
                {status:403}
            )
        }
        const accessToken = jwt.sign(
            {id:user._id},
            process.env.ACCESS_TOKEN_SECRET!,
            {expiresIn:"1h"}
        )

        const refreshToken = jwt.sign(
            {id:user._id},
            process.env.REFRESH_TOKEN_SECRET!,
            {expiresIn:"7d"}
        )

        user.refreshToken= refreshToken;
        await user.save();

        const response = NextResponse.json({
            message:"login successful",
            accessToken,
            user: {id:user._id, email:user.email},

        }, {status:200})

        response.cookies.set("refreshToken",refreshToken, {
            httpOnly:true,
            maxAge: 7*24*60*60,
            path:"/"
        } )

        return response;
        
    }catch (error: any) {
        return NextResponse.json({error:error.message},
            {status:500}
        )
    }
}