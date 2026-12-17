# Multi-stage Dockerfile for EnterpriseStock Spring Boot Backend
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /app
COPY pom.xml .

COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn verify -B -ntp

FROM eclipse-temurin:21-jre-noble
WORKDIR /app
RUN groupadd -r spring && useradd -r -g spring spring
USER spring:spring

COPY --from=builder /app/target/*.jar app.jar
ENV SERVER_PORT=8085
EXPOSE 8085

ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
