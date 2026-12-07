import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.module';

const METRICS = ['0-100', '100-200', '0-200', '402'];

@Controller('records')
export class RecordsController {
  constructor(private readonly db: PrismaService) {}

  @Get()
  list(@Query('metric') metric: string, @Query('class') cls: string) {
    if (!METRICS.includes(metric)) throw new BadRequestException(`metric: ${METRICS.join(', ')}`);
    if (cls !== 'stock' && cls !== 'tuned') throw new BadRequestException('class: stock, tuned');
    return this.db.worldRecord.findMany({
      where: { metric, class: cls },
      orderBy: [{ timeS: 'asc' }, { car: 'asc' }],
      omit: { id: true },
    });
  }
}
