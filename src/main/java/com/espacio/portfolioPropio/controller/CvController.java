package com.espacio.portfolioPropio.controller;

import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class CvController {

	@GetMapping("/cv")
	public ResponseEntity<Resource> downloadCv() {
		Resource cv = new ClassPathResource("static/CV_Alfonso_Redondo_Java_Backend.pdf");
		return ResponseEntity.ok()
				.contentType(MediaType.APPLICATION_PDF)
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=CV_Alfonso_Redondo_Java_Backend.pdf")
				.body(cv);
	}
}
