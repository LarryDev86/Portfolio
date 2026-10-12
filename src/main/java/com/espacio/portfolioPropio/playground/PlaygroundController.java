package com.espacio.portfolioPropio.playground;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** Solo se registra con el perfil playground-local. Requiere Spring Boot 3 o 4. */
@Profile("playground-local")
@RestController
public class PlaygroundController {
    private static final int MAX_SOURCE_BYTES = 12_000;
    private static final Set<String> HOSTS = Set.of("localhost", "127.0.0.1", "::1", "[::1]");
    private final String token = UUID.randomUUID().toString() + UUID.randomUUID();
    private final LocalJavaRunner runner = new LocalJavaRunner();

    private boolean local(HttpServletRequest request) {
        return Set.of("127.0.0.1", "::1", "0:0:0:0:0:0:0:1").contains(request.getRemoteAddr())
            && HOSTS.contains(request.getServerName().toLowerCase());
    }

    @GetMapping(value = "/api/playground/token", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, String>> token(HttpServletRequest request) {
        if (!local(request)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok().header("Cache-Control", "no-store").body(Map.of("token", token));
    }

    @PostMapping(value = "/api/playground/run", consumes = MediaType.TEXT_PLAIN_VALUE,
        produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LocalJavaRunner.Result> run(HttpServletRequest request) throws IOException {
        String provided = request.getHeader("X-Playground-Token");
        if (!local(request) || provided == null || !MessageDigest.isEqual(
            token.getBytes(StandardCharsets.UTF_8), provided.getBytes(StandardCharsets.UTF_8))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new LocalJavaRunner.Result("INVALID", "Este ejecutor solo admite peticiones locales del editor.", -1));
        }
        byte[] bytes = request.getInputStream().readNBytes(MAX_SOURCE_BYTES + 1);
        if (bytes.length > MAX_SOURCE_BYTES) return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
            .body(new LocalJavaRunner.Result("INVALID", "El código supera el límite de 12 KB.", -1));
        String source = new String(bytes, StandardCharsets.UTF_8);
        if (source.isBlank()) return ResponseEntity.badRequest()
            .body(new LocalJavaRunner.Result("INVALID", "Escribe un programa Java antes de ejecutarlo.", -1));
        LocalJavaRunner.Result result = runner.run(source);
        HttpStatus status = switch (result.status()) {
            case "BUSY" -> HttpStatus.TOO_MANY_REQUESTS;
            case "UNAVAILABLE" -> HttpStatus.SERVICE_UNAVAILABLE;
            default -> HttpStatus.OK;
        };
        return ResponseEntity.status(status).body(result);
    }
}
