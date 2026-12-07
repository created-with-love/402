import './env';
import { catalog } from '@402/core/catalog';
import { records } from '@402/core/records';
import { PrismaService } from './prisma/prisma.module';

/** Ідемпотентно: джерело правди про авто лежить у packages/core/src/catalog.ts. */
async function main() {
  const db = new PrismaService();
  try {
    for (const car of catalog) {
      const { make, model, generation, engine, gearbox, factory, slug, ...rest } = car;
      await db.$transaction(async (tx) => {
        const mk = await tx.make.upsert({ where: { name: make }, create: { name: make }, update: {} });
        const md = await tx.model.upsert({
          where: { makeId_name: { makeId: mk.id, name: model } },
          create: { makeId: mk.id, name: model },
          update: {},
        });
        const gen = await tx.generation.upsert({
          where: { modelId_code: { modelId: md.id, code: generation } },
          create: { modelId: md.id, code: generation },
          update: {},
        });
        await tx.engine.upsert({ where: { code: engine.code }, create: engine, update: engine });
        await tx.gearbox.upsert({ where: { code: gearbox.code }, create: gearbox, update: gearbox });
        const data = {
          ...rest,
          generationId: gen.id,
          engineCode: engine.code,
          gearboxCode: gearbox.code,
          factoryZeroTo100: factory.zeroTo100,
          factoryZeroTo200: factory.zeroTo200 ?? null,
        };
        await tx.variant.upsert({ where: { slug }, create: { slug, ...data }, update: data });
      });
    }
    // Прибрати те, чого більше немає в каталозі
    await db.$transaction([
      db.variant.deleteMany({ where: { slug: { notIn: catalog.map((c) => c.slug) } } }),
      db.generation.deleteMany({ where: { variants: { none: {} } } }),
      db.model.deleteMany({ where: { generations: { none: {} } } }),
      db.engine.deleteMany({ where: { variants: { none: {} } } }),
      db.gearbox.deleteMany({ where: { variants: { none: {} } } }),
      db.worldRecord.deleteMany(),
      db.worldRecord.createMany({ data: records }),
    ]);
    console.log(`Seeded ${catalog.length} cars, ${records.length} records`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
