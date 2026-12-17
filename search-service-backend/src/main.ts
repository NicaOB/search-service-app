import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { createValidationPipe } from './common/validation.js';

async function bootstrap() {
  
  const app = await NestFactory.create(AppModule);

  app.enableCors({
      origin: process.env.FRONTEND_URL || 'http://localhost:3001', // Puerto donde correrá Next.js
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
      credentials: true,
    });

  // Configuración de Swagger
  const config = new DocumentBuilder()
    .setTitle('Search Service API')
    .setDescription('API de Search as a Service con microservicios y crawling')
    .setVersion('1.0')
    .addBearerAuth()
    .addApiKey({ type: 'apiKey', in: 'header', name: 'Authorization', description: 'API Key de la cuenta, sin prefijo Bearer.' }, 'account-api-key')
    .addSecurityRequirements('bearer')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
  app.useGlobalPipes(createValidationPipe());
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Aplicación corriendo en: http://localhost:${port}`);
  console.log(`Swagger UI disponible en: http://localhost:${port}/api/docs`);
}
bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
