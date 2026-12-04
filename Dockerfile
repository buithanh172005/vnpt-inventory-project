# =====================================================================
#  VNPT Inventory - build 1 image chua ca giao dien (React) va API (Spring Boot)
#  Railway tu dong dung file nay khi deploy tu GitHub.
# =====================================================================

# ---------- 1. Build giao dien ----------
FROM node:22-alpine AS frontend
WORKDIR /fe
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---------- 2. Build backend (kem giao dien vao thu muc static) ----------
FROM maven:3.9-eclipse-temurin-17 AS backend
WORKDIR /be
COPY backend/pom.xml ./
RUN mvn -B -q dependency:go-offline || true
COPY backend/src ./src
COPY --from=frontend /fe/dist ./src/main/resources/static
RUN mvn -B -q -DskipTests package

# ---------- 3. Image chay ----------
FROM eclipse-temurin:17-jre
ENV TZ=Asia/Ho_Chi_Minh \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -Duser.timezone=Asia/Ho_Chi_Minh"
WORKDIR /app
COPY --from=backend /be/target/app.jar app.jar
EXPOSE 8080
CMD ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
