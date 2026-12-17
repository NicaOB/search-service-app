import { Body, Controller, Header, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CreateSiteDto } from '../sites/dto/create-site.dto.js';
import { CrawlerService } from './crawler.service.js';
import { traverseSite, type CrawlProgress } from './crawl-traversal.js';

@ApiTags('Sites')
@Controller('sites')
export class CrawlPreviewController {
  constructor(private readonly crawler: CrawlerService) {}

  @Post('test')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Probar una configuración sin guardar sitios, snapshots ni documentos' })
  async testConfiguration(@Body() configuration: CreateSiteDto, @CurrentUser() _ownerId: string) {
    const progress: CrawlProgress = { pagesVisited: 0, documentsExtracted: 0, pageErrors: [] };
    const documents: { url: string; data: Record<string, unknown> }[] = [];
    try {
      await traverseSite(this.crawler, configuration, progress, async (url, data) => { documents.push({ url, data }); });
      return { status: 'COMPLETED' as const, ...progress, documents };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'No se pudo completar la prueba.';
      return { status: 'FAILED' as const, ...progress, documents, errorMessage };
    }
  }
}
