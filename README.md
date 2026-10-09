# Portfolio de Alfonso Redondo

Portfolio personal creado con Java 17, Spring Boot, Thymeleaf, HTML y CSS.

## Requisitos

- Java 17 o superior
- Maven (o el wrapper incluido)

## Ejecutar en local

En Windows, desde la carpeta del proyecto:

```powershell
./mvnw.cmd spring-boot:run
```

Abre [http://localhost:8080](http://localhost:8080). Para crear el JAR ejecutable:

```powershell
./mvnw.cmd clean package
java -jar target/portfolioPropio-0.0.1-SNAPSHOT.jar
```

El puerto se puede cambiar con la variable de entorno `PORT`. El CV se sirve desde `/cv` y se encuentra en `src/main/resources/static/CV_Alfonso_Redondo.pdf`.

## Personalización

- Contenido de la página: `src/main/resources/templates/index.html`
- Estilos: `src/main/resources/static/css/styles.css`
- Nombre, contacto y enlaces: `PortfolioController.java`
- CV descargable: sustituye el PDF de `src/main/resources/static` por la versión actualizada.

Los enlaces de GitHub de los dos proyectos apuntan al perfil indicado en el CV porque no se facilitaron URLs individuales de repositorio. Actualízalos en `index.html` cuando tengas los enlaces concretos.
