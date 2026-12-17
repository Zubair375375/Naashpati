import nodemailer from "nodemailer";

const sendEmail = async (options) => {
  try {
    const hasSmtpConfig =
      process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_EMAIL &&
      process.env.SMTP_PASSWORD &&
      process.env.FROM_EMAIL;

    if (!hasSmtpConfig) {
      console.error(
        "Email configuration missing. Please configure SMTP_HOST, SMTP_PORT, SMTP_EMAIL, SMTP_PASSWORD, and FROM_EMAIL in .env file."
      );
      throw new Error(
        "Email service is not configured. Please contact the administrator."
      );
    }

    // Check if credentials are placeholder values
    if (
      process.env.SMTP_EMAIL === "your_email@gmail.com" ||
      process.env.SMTP_PASSWORD === "your_app_password"
    ) {
      console.error(
        "SMTP credentials are still placeholder values. Please configure real Gmail credentials in the .env file."
      );
      throw new Error(
        "Email service is not properly configured. Please contact the administrator."
      );
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false, // upgrade later with STARTTLS
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    // Define email options
    const mailOptions = {
      from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
      to: options.email,
      ...(options.replyTo ? { replyTo: options.replyTo } : {}),
      subject: options.subject,
      text: options.message || options.text || "",
      ...(options.html ? { html: options.html } : {}),
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent: " + info.messageId);
    return info;
  } catch (error) {
    console.error("Failed to send email:", error.message);
    if (error.response) {
      console.error("SMTP response:", error.response);
    }
    throw error;
  }
};

export { sendEmail };
