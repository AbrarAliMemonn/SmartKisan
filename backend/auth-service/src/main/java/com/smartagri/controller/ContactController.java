package com.smartagri.controller;

import com.smartagri.dto.request.ContactRequest;
import com.smartagri.dto.response.ApiResponse;
import com.smartagri.service.EmailService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/contact")
@RequiredArgsConstructor
@Slf4j
public class ContactController {

    private final EmailService emailService;

    @Value("${app.mail.contact-destination:abraralimemon23@gmail.com}")
    private String defaultContactDest;

    @PostMapping
    public ApiResponse<Void> submitInquiry(@Valid @RequestBody ContactRequest request) {
        String targetEmail = (request.getDestEmail() != null && !request.getDestEmail().isBlank())
                ? request.getDestEmail().trim()
                : defaultContactDest;

        log.info("Contact form inquiry received from {} <{}>, forwarding to {}",
                request.getName(), request.getEmail(), targetEmail);

        emailService.sendContactEmail(
                request.getName(),
                request.getEmail(),
                request.getPhone(),
                request.getMessage(),
                targetEmail
        );

        return ApiResponse.message("Thank you! Your message has been sent successfully.");
    }
}
