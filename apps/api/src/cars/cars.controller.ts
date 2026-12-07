import { Controller, Get, Param } from '@nestjs/common';
import { CarsService } from './cars.service';

@Controller('cars')
export class CarsController {
  constructor(private readonly cars: CarsService) {}

  @Get()
  list() {
    return this.cars.list();
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.cars.get(slug);
  }
}
