package com.espacio.portfolioPropio.playground;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/** Para programas de confianza ejecutados localmente. NO es un sandbox. */
public final class LocalJavaRunner {
    private static final int MAX_OUTPUT = 8192;
    private final Semaphore slot = new Semaphore(1);
    public record Result(String status, String output, int exitCode) { }

    public Result run(String source) {
        if (!slot.tryAcquire()) return new Result("BUSY", "Ya hay un programa en ejecución. Espera a que termine.", -1);
        Path directory = null;
        try {
            Path bin = Path.of(System.getProperty("java.home"), "bin");
            String suffix = System.getProperty("os.name").toLowerCase().contains("win") ? ".exe" : "";
            Path compiler = bin.resolve("javac" + suffix);
            Path java = bin.resolve("java" + suffix);
            if (!Files.isRegularFile(compiler)) return new Result("UNAVAILABLE", "La aplicación no está usando un JDK completo. Selecciona un JDK 17 o superior en la configuración de ejecución de IntelliJ.", -1);
            directory = Files.createTempDirectory("portfolio-java-local-");
            Files.writeString(directory.resolve("Main.java"), source, StandardCharsets.UTF_8);
            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
            Result compiled = execute(List.of(compiler.toString(), "-J-Xmx128m", "-encoding", "UTF-8", "--release", "17", "Main.java"), directory, deadline);
            if (!compiled.status().equals("OK")) return compiled;
            Result ran = execute(List.of(java.toString(), "-Xmx64m", "-XX:ActiveProcessorCount=1", "-cp", directory.toString(), "Main"), directory, deadline);
            return new Result(ran.status(), compiled.output() + ran.output(), ran.exitCode());
        } catch (IOException ex) {
            return new Result("UNAVAILABLE", "No se pudo iniciar Java o escribir el directorio temporal. Revisa el JDK y los permisos de tu usuario.", -1);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return new Result("UNAVAILABLE", "Ejecución interrumpida.", -1);
        } finally {
            if (directory != null) deleteTree(directory);
            slot.release();
        }
    }

    private Result execute(List<String> args, Path directory, long deadline) throws IOException, InterruptedException {
        ProcessBuilder builder = new ProcessBuilder(args).directory(directory.toFile()).redirectErrorStream(true);
        // No propagar contraseñas ni tokens configurados como variables de la aplicación.
        String systemRoot = builder.environment().get("SystemRoot");
        builder.environment().clear();
        if (systemRoot != null) builder.environment().put("SystemRoot", systemRoot);
        builder.environment().put("TEMP", directory.toString());
        builder.environment().put("TMP", directory.toString());
        Process process = builder.start();
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        AtomicBoolean overflow = new AtomicBoolean(false);
        AtomicBoolean readFailed = new AtomicBoolean(false);
        Thread reader = new Thread(() -> {
            try (var stream = process.getInputStream()) {
                byte[] bytes = new byte[1024];
                int n;
                while ((n = stream.read(bytes)) != -1) {
                    synchronized (output) {
                        int remaining = MAX_OUTPUT - output.size();
                        output.write(bytes, 0, Math.min(remaining, n));
                        if (n > remaining) overflow.set(true);
                    }
                }
            } catch (IOException ex) { readFailed.set(true); }
        }, "local-java-console");
        reader.setDaemon(true);
        reader.start();
        try {
            // No se admite entrada interactiva en esta versión.
            process.getOutputStream().close();
            boolean ended = false;
            while (System.nanoTime() < deadline && !overflow.get()) {
                if (process.waitFor(50, TimeUnit.MILLISECONDS)) { ended = true; break; }
            }
            if (!ended || overflow.get()) {
                stop(process);
                reader.join(1000);
                return new Result(overflow.get() ? "OUTPUT_LIMIT" : "TIMEOUT",
                    text(output) + "\n" + (overflow.get() ? "Salida limitada a 8 KB." : "Tiempo máximo: 10 segundos."), -1);
            }
            reader.join(1000);
            if (overflow.get()) return new Result("OUTPUT_LIMIT", text(output) + "\nSalida limitada a 8 KB.", -1);
            if (readFailed.get() || reader.isAlive()) return new Result("UNAVAILABLE", "No se pudo recuperar toda la salida del programa.", -1);
            int exit = process.exitValue();
            return new Result(exit == 0 ? "OK" : "ERROR", text(output), exit);
        } finally {
            stop(process);
            if (reader.isAlive()) { process.getInputStream().close(); reader.interrupt(); }
        }
    }

    private static String text(ByteArrayOutputStream output) {
        synchronized (output) { return output.toString(StandardCharsets.UTF_8); }
    }

    private static void stop(Process process) {
        // Es una limpieza de procesos, no una garantía de aislamiento de código hostil.
        process.descendants().forEach(child -> { if (child.isAlive()) child.destroyForcibly(); });
        if (process.isAlive()) {
            process.destroyForcibly();
            try { process.waitFor(1, TimeUnit.SECONDS); }
            catch (InterruptedException ex) { Thread.currentThread().interrupt(); }
        }
    }

    private static void deleteTree(Path directory) {
        try (var paths = Files.walk(directory)) {
            paths.sorted(Comparator.reverseOrder()).forEach(path -> {
                try { Files.deleteIfExists(path); }
                catch (IOException ex) { /* Windows puede retener temporalmente un archivo. */ }
            });
        } catch (IOException ex) { /* La limpieza no debe ocultar el resultado. */ }
    }
}
