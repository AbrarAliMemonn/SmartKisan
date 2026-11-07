package com.smartagri.service.impl;

import com.smartagri.entity.OtpPurpose;
import com.smartagri.exception.EmailSendException;
import com.smartagri.service.EmailService;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String from;

    @Value("${app.mail.from-name:Smart Agriculture}")
    private String fromName;

    @Override
    public void sendOtpEmail(String to, String otp, OtpPurpose purpose, long validMinutes) {
        String subject;
        String intro;
        if (purpose == OtpPurpose.PASSWORD_RESET) {
            subject = "Your password reset code";
            intro = "Use the code below to reset your password.";
        } else {
            subject = "Verify your email address";
            intro = "Use the code below to verify your email address.";
        }

        String html = """
                <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;padding:24px;\
                border:1px solid #e5e7eb;border-radius:8px">
                  <h2 style="color:#166534;margin-top:0">%s</h2>
                  <p>%s</p>
                  <p style="font-size:32px;letter-spacing:8px;font-weight:bold;text-align:center;\
                background:#f0fdf4;padding:12px;border-radius:6px">%s</p>
                  <p>This code is valid for %d minutes. Do not share it with anyone.</p>
                  <p style="color:#6b7280;font-size:12px">If you did not request this, you can safely ignore this email.</p>
                </div>
                """.formatted(fromName, intro, otp, validMinutes);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(from, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("OTP email ({}) sent to {}", purpose, to);
        } catch (MessagingException | UnsupportedEncodingException | MailException e) {
            log.error("Failed to send OTP email to {}: {}", to, e.getMessage());
            throw new EmailSendException("Unable to send email right now. Please try again later.", e);
        }
    }

    @Override
    public void sendContactEmail(String senderName, String senderEmail, String senderPhone, String content, String destEmail) {
        String targetEmail = (destEmail != null && !destEmail.isBlank()) ? destEmail.trim() : "abraralimemon23@gmail.com";
        String subject = "[SmartKisan Inquiry] New Message from " + senderName;
        String phoneDisplay = (senderPhone != null && !senderPhone.isBlank()) ? senderPhone.trim() : "Not provided";

        String html = """
                <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;\
                max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background-color:#ffffff;color:#1e293b;">
                  <div style="border-bottom:2px solid #22c55e;padding-bottom:16px;margin-bottom:20px;">
                    <h2 style="margin:0;color:#15803d;font-size:20px;font-weight:700;">SmartKisan Platform Inquiry</h2>
                  </div>
                  <p style="font-size:15px;line-height:1.5;color:#475569;margin-bottom:20px;">
                    A new inquiry has been submitted via the SmartKisan Contact Us form:
                  </p>
                  <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:20px;">
                    <table style="width:100%%;border-collapse:collapse;font-size:14px;">
                      <tr>
                        <td style="padding:6px 0;color:#64748b;font-weight:600;width:130px;">Sender Name:</td>
                        <td style="padding:6px 0;color:#0f172a;font-weight:500;">%s</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;color:#64748b;font-weight:600;">Email Address:</td>
                        <td style="padding:6px 0;color:#0f172a;"><a href="mailto:%s" style="color:#16a34a;text-decoration:none;">%s</a></td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;color:#64748b;font-weight:600;">Phone Number:</td>
                        <td style="padding:6px 0;color:#0f172a;">%s</td>
                      </tr>
                    </table>
                  </div>
                  <div style="margin-bottom:24px;">
                    <h3 style="font-size:14px;text-transform:uppercase;letter-spacing:0.05em;color:#64748b;margin-bottom:8px;">Message:</h3>
                    <div style="background-color:#f0fdf4;border-left:4px solid #22c55e;border-radius:6px;padding:16px;font-size:15px;line-height:1.6;color:#166534;white-space:pre-wrap;">%s</div>
                  </div>
                  <div style="border-top:1px solid #e2e8f0;padding-top:16px;font-size:12px;color:#94a3b8;text-align:center;">
                    SmartKisan IoT &bull; Pakistan's Smart Agriculture Platform &bull; Delivered to %s
                  </div>
                </div>
                """.formatted(senderName, senderEmail, senderEmail, phoneDisplay, content, targetEmail);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(from, "SmartKisan Contact Form");
            helper.setReplyTo(senderEmail);
            helper.setTo(targetEmail);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Contact inquiry email from {} ({}) successfully delivered to {}", senderName, senderEmail, targetEmail);
        } catch (MessagingException | UnsupportedEncodingException | MailException e) {
            log.error("Failed to send contact inquiry email from {}: {}", senderEmail, e.getMessage());
            throw new EmailSendException("Unable to send inquiry right now. Please try again later.", e);
        }
    }
}
