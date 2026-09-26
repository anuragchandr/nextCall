import { connect } from "@/dbConfig/db-config";
import User from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

connect();

// Create a transporter for sending emails
const smtpPort = Number(process.env.SMTP_PORT || 2525);
const smtpSecure = process.env.SMTP_SECURE === "true" || smtpPort === 465;

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "sandbox.smtp.mailtrap.io",
  port: smtpPort,
  secure: smtpSecure,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Function to send verification email
const sendVerificationEmail = async (
  email: string,
  htmlContent: string,
) => {
  await transport.sendMail({
    from: process.env.FROM_EMAIL,
    to: email,
    subject: "Verify your email",
    html: `${htmlContent}`,
  });
};

export async function POST(request: NextRequest) {
  try {
    const reqBody = await request.json();
    const { fullName, email, password } = reqBody;
    console.log(reqBody);

    const user = await User.findOne({ email });

    if (user) {
      return NextResponse.json(
        { error: "user already exist" },
        { status: 400 },
      );
    }

    //hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    //create new user
    const newUser = new User({
      email,
      fullName,
      password: hashedPassword,
    });

    const verificationToken = jwt.sign(
      { id: newUser._id },
      process.env.TOKEN_SECRET!,
      { expiresIn: "1d" },
    );
    newUser.verifyToken = verificationToken;
    newUser.verifyTokenExpiry = new Date(Date.now() + 3600000 * 24); // 24 hour from now

    const verificationLink = `http://localhost:3000/register/verify?token=${newUser.verifyToken}&email=${newUser.email}`;

    const htmlContent = `
  <!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Email Verification</title>
</head>

<body style="margin:0;padding:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;">

  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fb;padding:40px 20px;">
    <tr>
      <td align="center">

        <!-- Main Card -->
        <table width="600" cellpadding="0" cellspacing="0"
          style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 25px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td
              style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:40px 30px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:30px;">
                JobTrackPro
              </h1>
              <p style="margin-top:10px;color:#dbeafe;font-size:16px;">
                Your Career Journey Starts Here 🚀
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 35px;">

              <h2 style="margin-top:0;color:#222;font-size:24px;">
                Welcome, ${fullName}! 👋
              </h2>

              <p style="font-size:16px;line-height:1.8;color:#555;">
                Thank you for signing up with <strong>JobTrackPro</strong>.
                To activate your account and begin tracking your job applications,
                please verify your email address.
              </p>

              <!-- Button -->
              <table cellpadding="0" cellspacing="0" align="center" style="margin:35px auto;">
                <tr>
                  <td align="center" bgcolor="#2563eb" style="border-radius:8px;">
                    <a href="${verificationLink}"
                      style="display:inline-block;padding:15px 35px;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">
                      Verify Email
                    </a>
                  </td>
                </tr>
              </table>

              <p style="font-size:15px;color:#666;line-height:1.7;">
                This verification link will expire in
                <strong>24 hours</strong>.
              </p>

              <p style="font-size:15px;color:#666;line-height:1.7;">
                If the button doesn't work, copy and paste this link into your
                browser:
              </p>

              <p style="background:#f5f7fa;padding:12px;border-radius:8px;word-break:break-all;font-size:14px;color:#2563eb;">
                ${verificationLink}
              </p>

              <hr style="border:none;border-top:1px solid #e5e7eb;margin:35px 0;">

              <p style="font-size:14px;color:#888;">
                If you didn't create a JobTrackPro account, you can safely ignore
                this email.
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;padding:25px;text-align:center;">
              <p style="margin:0;font-size:14px;color:#777;">
                © 2026 <strong>JobTrackPro</strong>. All rights reserved.
              </p>

              <p style="margin-top:8px;font-size:13px;color:#999;">
                Helping you organize applications, interviews, and career
                opportunities.
              </p>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;
    console.log("Verification link:", verificationLink);

    try {
      await sendVerificationEmail(newUser.email, htmlContent);
      await newUser.save();
      return NextResponse.json({
        success: true,
        message: "User created, check email",
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to send verification email";
      console.error("Email sending failed:", message);
      return NextResponse.json(
        { error: message },
        { status: 500 },
      );
    }

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Something went wrong";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
