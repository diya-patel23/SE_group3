import nodemailer from 'nodemailer';

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || 'Clinic Management System'}" <${process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`Email sent to ${to}`);
  } catch (error) {
    console.error('Email sending error:', error.message);
  }
};

const sendAppointmentConfirmation = async (patientEmail, details) => {
  await sendEmail({
    to: patientEmail,
    subject: 'Appointment Confirmed',
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563EB;">Appointment Confirmed!</h2>
        <p>Your appointment has been confirmed with the following details:</p>
        <div style="background: #EFF6FF; padding: 16px; border-radius: 12px; margin: 16px 0;">
          <p><strong>Doctor:</strong> ${details.doctorName}</p>
          <p><strong>Date:</strong> ${details.date}</p>
          <p><strong>Time:</strong> ${details.time}</p>
          <p><strong>Type:</strong> ${details.consultationType}</p>
          <p><strong>Fee:</strong> ₹${details.fee}</p>
        </div>
        <p style="color: #64748B; font-size: 14px;">Thank you for using our clinic management system.</p>
      </div>
    `,
  });
};

const sendAppointmentDeclined = async (patientEmail, details) => {
  await sendEmail({
    to: patientEmail,
    subject: 'Appointment Declined — Refund Initiated',
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #EF4444;">Appointment Declined</h2>
        <p>Unfortunately, your appointment request has been declined.</p>
        <div style="background: #FEF2F2; padding: 16px; border-radius: 12px; margin: 16px 0;">
          <p><strong>Doctor:</strong> ${details.doctorName}</p>
          <p><strong>Date:</strong> ${details.date}</p>
          <p><strong>Time:</strong> ${details.time}</p>
          <p><strong>Refund Amount:</strong> ₹${details.fee}</p>
        </div>
        <p>Your payment of ₹${details.fee} will be refunded within 5–7 business days.</p>
        <p style="color: #64748B; font-size: 14px;">We apologize for any inconvenience.</p>
      </div>
    `,
  });
};

const sendAppointmentCancelled = async (patientEmail, details) => {
  await sendEmail({
    to: patientEmail,
    subject: 'Appointment Cancelled',
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #F59E0B;">Appointment Cancelled</h2>
        <p>Your appointment has been cancelled as per your request.</p>
        <div style="background: #FFFBEB; padding: 16px; border-radius: 12px; margin: 16px 0;">
          <p><strong>Doctor:</strong> ${details.doctorName}</p>
          <p><strong>Date:</strong> ${details.date}</p>
          <p><strong>Time:</strong> ${details.time}</p>
        </div>
        <p><strong>Note:</strong> No refund will be issued for patient-initiated cancellations.</p>
        <p style="color: #64748B; font-size: 14px;">Thank you for using our clinic management system.</p>
      </div>
    `,
  });
};

export {
  sendEmail,
  sendAppointmentConfirmation,
  sendAppointmentDeclined,
  sendAppointmentCancelled,
};
