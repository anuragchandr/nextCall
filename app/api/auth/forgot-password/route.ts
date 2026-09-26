import {connect} from "@/dbConfig/db-config";
import User from "@/models/userModel"
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

connect()

export async function POST(request:NextRequest) {
    try{
        const reqBody = await request.json()
        const {email} = reqBody
        console.log(reqBody, email)

        const user = await User.findOne({email});

        if(!user) {
            return NextResponse.json({error:"User not found"},
                {status:404}
            )
        }

        
        return NextResponse.json({message:"reset password link sent to your email"},
            {status:200}
        )

    }catch(err:any){
        return NextResponse.json({error:err.message},
            {status:500}
        )
    }
}