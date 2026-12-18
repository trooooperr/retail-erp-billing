import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Item } from './models/Item.js';
import { StockLog } from './models/StockLog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const ITEMS_DATA = [
  // RUSK
  { category: 'RUSK', name: 'MARIO-Rusk 70gm*42pkt', piecesPerBox: 42, mrp: 10, boxRate: 365.56, hsn: '19023090', gstRate: 5, stockPieces: 2772 },
  { category: 'RUSK', name: 'MARIO-Rusk 70gm*36pkt', piecesPerBox: 36, mrp: 10, boxRate: 313.33, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'RUSK', name: 'MARIO-Rusk 120gm*36pkt', piecesPerBox: 36, mrp: 20, boxRate: 626.83, hsn: '19054000', gstRate: 5, stockPieces: 360 },
  { category: 'RUSK', name: 'MARIO-Rusk 120gm*42pkt', piecesPerBox: 42, mrp: 20, boxRate: 730.35, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'RUSK', name: 'MARIO-Rusk 180gm*24pkt', piecesPerBox: 24, mrp: 30, boxRate: 618.60, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'RUSK', name: 'MARIO-Rusk 225gm*26pkt', piecesPerBox: 26, mrp: 50, boxRate: 1017.17, hsn: '19054000', gstRate: 5, stockPieces: 130 },
  { category: 'RUSK', name: 'MARIO-Rusk 410gm*12pkt', piecesPerBox: 12, mrp: 70, boxRate: 618.60, hsn: '19054000', gstRate: 5, stockPieces: 60 },
  { category: 'RUSK', name: 'MARIO-Dunkin Rusk 360gm*16pkt', piecesPerBox: 16, mrp: 80, boxRate: 827.97, hsn: '19054000', gstRate: 5, stockPieces: 112 },
  { category: 'RUSK', name: 'MARIO-Milk Rusk 60gm*42pkt', piecesPerBox: 42, mrp: 10, boxRate: 365.56, hsn: '19054000', gstRate: 5, stockPieces: 420 },
  { category: 'RUSK', name: 'MARIO-Khus Rusk 71gm*24pkt', piecesPerBox: 24, mrp: 10, boxRate: 199.08, hsn: '19054000', gstRate: 5, stockPieces: 240 },
  { category: 'RUSK', name: 'MARIO-Milk Rusk 120gm*36pkt', piecesPerBox: 36, mrp: 20, boxRate: 626.83, hsn: '19054000', gstRate: 5, stockPieces: 360 },

  // PUFF
  { category: 'PUFF', name: 'Mario Bakery Crispy 200gm*24pkt', piecesPerBox: 24, mrp: 50, boxRate: 967.11, hsn: '19052000', gstRate: 5, stockPieces: 48 },

  // NOODLES
  { category: 'NOODLES', name: 'MARIO-Masala Noodle (28gm*144pkt)', piecesPerBox: 144, mrp: 5, boxRate: 582.90, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'NOODLES', name: 'MARIO-Masala Noodle (96pkt*52gm)', piecesPerBox: 96, mrp: 10, boxRate: 827.55, hsn: '19023090', gstRate: 5, stockPieces: 192 },
  { category: 'NOODLES', name: 'MARIO-Masala Noodle (36pkt*100gm)', piecesPerBox: 36, mrp: 20, boxRate: 620.70, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'NOODLES', name: 'MARIO-Masala Noodle 4Family Pack-24pkt', piecesPerBox: 24, mrp: 55, boxRate: 999.31, hsn: '19023090', gstRate: 5, stockPieces: 48 },
  { category: 'NOODLES', name: 'MARIO-Masala Noodle (12pkt*560gm)', piecesPerBox: 12, mrp: 110, boxRate: 1033.79, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'NOODLES', name: 'Mario Tez Tadka Noodle (48pkt*75gm)', piecesPerBox: 48, mrp: 15, boxRate: 544.79, hsn: '19023090', gstRate: 5, stockPieces: 180 },
  { category: 'NOODLES', name: 'Mario Tez Tadka Noodle 4Family Pack 300 gm-12pk', piecesPerBox: 12, mrp: 60, boxRate: 541.95, hsn: '19023090', gstRate: 5, stockPieces: 24 },

  // BISCUIT 5/-
  { category: 'BISCUIT 5/-', name: 'Mario Cashew Biks Biscuit 35gm*144pkt', piecesPerBox: 144, mrp: 5, boxRate: 617.47, hsn: '19059020', gstRate: 5, stockPieces: 720 },
  { category: 'BISCUIT 5/-', name: 'Mario Crunchy Coconut Biscuit 35gm*144pk', piecesPerBox: 144, mrp: 5, boxRate: 617.47, hsn: '19059020', gstRate: 5, stockPieces: 4320 },
  { category: 'BISCUIT 5/-', name: 'Mario Butter Biks Biscuit 35gm*144pkt', piecesPerBox: 144, mrp: 5, boxRate: 617.47, hsn: '19059020', gstRate: 5, stockPieces: 720 },
  { category: 'BISCUIT 5/-', name: 'Mario Butter Jeera Biscuit 37gm*120pkt', piecesPerBox: 120, mrp: 5, boxRate: 515.51, hsn: '19059020', gstRate: 5, stockPieces: 600 },
  { category: 'BISCUIT 5/-', name: 'Mario Cream Biscuit 32gm*144pkt', piecesPerBox: 144, mrp: 5, boxRate: 617.47, hsn: '19059020', gstRate: 5, stockPieces: 1296 },

  // BISCUIT 10/-
  { category: 'BISCUIT 10/-', name: 'Mario Cashew Biks Biscuit 60gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 420 },
  { category: 'BISCUIT 10/-', name: 'Mario Crunchy Coconut Biscuit 63gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 420 },
  { category: 'BISCUIT 10/-', name: 'Mario Bourbon Biscuit 60gm*48pkt', piecesPerBox: 48, mrp: 10, boxRate: 400.37, hsn: '19059020', gstRate: 5, stockPieces: 240 },
  { category: 'BISCUIT 10/-', name: 'Mario Butter Biks Biscuit 67gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 420 },
  { category: 'BISCUIT 10/-', name: 'Mario Butter Jeera Biscuit 65gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 420 },
  { category: 'BISCUIT 10/-', name: 'Mario Cream Biscuit 64gm*60pkt', piecesPerBox: 60, mrp: 10, boxRate: 486.38, hsn: '19059020', gstRate: 5, stockPieces: 600 },
  { category: 'BISCUIT 10/-', name: 'Mario Choco Malt Biscuit 70gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 168 },
  { category: 'BISCUIT 10/-', name: 'Mario Crackem Biscuit 72gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 168 },
  { category: 'BISCUIT 10/-', name: 'Mario Half Half Biscuit 63gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'BISCUIT 10/-', name: 'Mario Marie Biscuits 73gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 168 },
  { category: 'BISCUIT 10/-', name: 'Mario Milk Biscuit 65gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 168 },
  { category: 'BISCUIT 10/-', name: 'Mario Nice Coconut Biscuit 66gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 168 },
  { category: 'BISCUIT 10/-', name: 'Mario Pistachio Biscuit 53gm*84pkt', piecesPerBox: 84, mrp: 10, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 168 },

  // BISCUIT 20/-
  { category: 'BISCUIT 20/-', name: 'Mario Cashew Biks Biscuit 134gm*42pkt', piecesPerBox: 42, mrp: 20, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 420 },
  { category: 'BISCUIT 20/-', name: 'Mario Crunchy Coconut Biscuit 138gm*42pk', piecesPerBox: 42, mrp: 20, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 420 },
  { category: 'BISCUIT 20/-', name: 'Mario Butter Biks Biscuit 134gm*42pkt', piecesPerBox: 42, mrp: 20, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 420 },
  { category: 'BISCUIT 20/-', name: 'Mario Butter Jeera Biscuit 130gm*42pkt', piecesPerBox: 42, mrp: 20, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 210 },
  { category: 'BISCUIT 20/-', name: 'Mario Pistachio Biscuit 105gm*42pkt', piecesPerBox: 42, mrp: 20, boxRate: 700.62, hsn: '19059020', gstRate: 5, stockPieces: 420 },

  // CAKE 10/-
  { category: 'CAKE 10/-', name: 'Mario Veg Choco Slice Cake 30gm*60pk', piecesPerBox: 60, mrp: 10, boxRate: 481.82, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'CAKE 10/-', name: 'Mario Veg Mix Fruit Slice Cake 60gm*40pk', piecesPerBox: 40, mrp: 20, boxRate: 615.91, hsn: '', gstRate: 5, stockPieces: 0 },

  // CANDY
  { category: 'CANDY', name: 'TRDP Nimbu Pani Candy 570gm', piecesPerBox: 18, mrp: 150, boxRate: 2090.91, hsn: '', gstRate: 5, stockPieces: 0 },
  { category: 'CANDY', name: 'TRDP DILLI6 IMLI Soft Candy 770gm', piecesPerBox: 20, mrp: 220, boxRate: 3289.64, hsn: '', gstRate: 5, stockPieces: 0 },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas for seeding...');

  let inserted = 0;
  let updated = 0;

  for (const data of ITEMS_DATA) {
    const existing = await Item.findOne({ name: data.name });
    if (existing) {
      await Item.updateOne({ _id: existing._id }, { $set: { category: data.category } });
      updated++;
    } else {
      const created = await Item.create({
        ...data,
        lowStockThresholdPieces: data.piecesPerBox,
      });
      if (data.stockPieces > 0) {
        const boxes = Math.floor(data.stockPieces / data.piecesPerBox);
        await StockLog.create({
          itemId: created._id,
          itemName: created.name,
          type: 'IN',
          piecesChanged: data.stockPieces,
          displayQty: `${boxes} B`,
          previousStockPieces: 0,
          newStockPieces: data.stockPieces,
          reason: 'Opening Stock Seed',
        });
      }
      inserted++;
    }
  }

  console.log(`Category sync complete: ${inserted} inserted, ${updated} updated. Total: ${ITEMS_DATA.length}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
