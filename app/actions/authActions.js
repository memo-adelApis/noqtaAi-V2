"use server";

import { connectToDB } from "@/utils/database";
import User from "@/models/User";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(3, "الاسم قصير جداً"),
  email: z.string().email("بريد إلكتروني غير صالح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

export async function registerSubscriber(data) {
  try {
    const validation = registerSchema.safeParse(data);
    if (!validation.success) throw new Error(validation.error.errors[0].message);

    const { name, email, password } = validation.data;
    await connectToDB();

    const existingUser = await User.findOne({ email });
    if (existingUser) throw new Error("هذا البريد الإلكتروني مستخدم بالفعل");

    const newUser = new User({
      name,
      email,
      password,
      role: "subscriber",
      provider: "credentials",
      isActive: true,
      username: email,
    });

    await newUser.save();
    newUser.mainAccountId = newUser._id;
    await newUser.save();

    return { success: true, data: JSON.parse(JSON.stringify(newUser)) };
  } catch (error) {
    // console.error("❌ Error registering user:", error);
    return { success: false, error:'حصل خطأ أثناء إنشاء الحساب. يرجى المحاولة مرة أخرى.'};
  }
}
