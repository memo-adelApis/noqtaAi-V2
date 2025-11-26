import { connectToDB } from "@/utils/database";
import User from "@/models/User";
import { NextResponse } from "next/server";



export async function GET()
{

    const users = await User.find({})

    return NextResponse.json({users : users}, {status : 200})

}