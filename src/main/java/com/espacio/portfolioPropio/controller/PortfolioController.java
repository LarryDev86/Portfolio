package com.espacio.portfolioPropio.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PortfolioController {

    @Value("${NUMERO_WHATSAPP}")
    private String numeroWhatsapp;
    @Value("${app.amigo-url}")
    private String amigoUrl;
    @Value("${app.decomood-url}")
    private String decomoodUrl;

	@GetMapping("/")
	public String home(Model model) {
		model.addAttribute("nombre", "Alfonso Redondo Adame");
		model.addAttribute("email", "redondoalfonso86@gmail.com");
		model.addAttribute("telefono", "628 293 830");
		model.addAttribute("ubicacion", "Santa Coloma de Gramenet, Barcelona");
		model.addAttribute("github", "https://github.com/LarryDev86");
		model.addAttribute("linkedin", "https://linkedin.com/in/alfonso-redondo-adame");
        model.addAttribute("numero",numeroWhatsapp);
        model.addAttribute("amigoUrl",amigoUrl);
        model.addAttribute("decomoodUrl",decomoodUrl);
        return "index";
	}
}
