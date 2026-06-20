import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seeding...')

  // 1. Find or create User and Farm
  // Check if our default user exists or if there's any owner user
  let user = await prisma.user.findFirst({
    where: { role: 'OWNER' },
  })

  let farmId = user?.farmId

  if (!user) {
    console.log('Creating default OWNER user and farm...')
    const farm = await prisma.farm.create({
      data: {
        name: "Eco-Poultry Farm",
        location: "Green Valley Farm Sector 2",
      },
    })
    farmId = farm.id

    const passwordHash = await bcrypt.hash('password123', 12)
    user = await prisma.user.create({
      data: {
        name: 'Gogo Owner',
        email: 'davidbwimba530@gmail.com',
        passwordHash,
        role: 'OWNER',
        farmId: farm.id,
      },
    })
  } else if (!farmId) {
    console.log('Linking existing owner user to a new farm...')
    const farm = await prisma.farm.create({
      data: {
        name: `${user.name}'s Eco Farm`,
        location: "Valley Farms Area 4",
      },
    })
    farmId = farm.id
    await prisma.user.update({
      where: { id: user.id },
      data: { farmId: farm.id },
    })
  }

  const activeFarmId = farmId as string
  console.log(`Farm associated: ID = ${activeFarmId}`)

  // Clean existing data for this farm to ensure a fresh, consistent seed
  console.log('Cleaning existing database records for a clean seed...')
  
  // 1. Delete expenses and incomes
  await prisma.expense.deleteMany({ where: { farmId: activeFarmId } })
  await prisma.income.deleteMany({ where: { farmId: activeFarmId } })
  
  // 2. Delete inventory transactions for this farm's items
  const inventoryItems = await prisma.inventoryItem.findMany({
    where: { farmId: activeFarmId },
    select: { id: true },
  })
  const itemIds = inventoryItems.map((item) => item.id)
  await prisma.inventoryTransaction.deleteMany({
    where: { itemId: { in: itemIds } },
  })

  // 3. Delete sale items and sale orders
  const saleOrders = await prisma.saleOrder.findMany({
    where: { farmId: activeFarmId },
    select: { id: true },
  })
  const saleOrderIds = saleOrders.map((order) => order.id)
  await prisma.saleItem.deleteMany({
    where: { saleOrderId: { in: saleOrderIds } },
  })
  await prisma.saleOrder.deleteMany({ where: { farmId: activeFarmId } })

  // 4. Delete inventory items
  await prisma.inventoryItem.deleteMany({ where: { farmId: activeFarmId } })
  
  // 5. Delete child records for all flocks belonging to this farm
  const farmFlocks = await prisma.flock.findMany({
    where: { farmId: activeFarmId },
    select: { id: true },
  })
  const flockIds = farmFlocks.map((f) => f.id)
  
  await prisma.mortalityLog.deleteMany({ where: { flockId: { in: flockIds } } })
  await prisma.eggProduction.deleteMany({ where: { flockId: { in: flockIds } } })
  await prisma.feedLog.deleteMany({ where: { flockId: { in: flockIds } } })
  await prisma.vaccinationRecord.deleteMany({ where: { flockId: { in: flockIds } } })
  await prisma.medicationLog.deleteMany({ where: { flockId: { in: flockIds } } })
  await prisma.diseaseReport.deleteMany({ where: { flockId: { in: flockIds } } })
  
  // 6. Delete flocks
  await prisma.flock.deleteMany({ where: { farmId: activeFarmId } })

  // 7. Delete global feed types
  await prisma.feedType.deleteMany({})

  // 2. Create Feed Types
  console.log('Seeding feed types...')
  const layerMash = await prisma.feedType.create({
    data: {
      name: 'Layer Mash Premium',
      unit: 'kg',
      costPerUnit: 0.85,
      supplier: 'Cargill Farming Co.',
    },
  })

  const starterFeed = await prisma.feedType.create({
    data: {
      name: 'Chicks Starter Crumble',
      unit: 'kg',
      costPerUnit: 0.95,
      supplier: 'Cargill Farming Co.',
    },
  })

  const broilerFinisher = await prisma.feedType.create({
    data: {
      name: 'Broiler Finisher Pellets',
      unit: 'kg',
      costPerUnit: 1.05,
      supplier: 'Purina Animal Nutrition',
    },
  })

  // 3. Create Inventory Items (Initial values before seeding transactions)
  // Feed Stock initial amounts
  const layerMashInvInitial = 4000 // kg
  const starterFeedInvInitial = 2000 // kg
  const broilerFinisherInvInitial = 1500 // kg

  console.log('Seeding initial inventory items...')
  const layerMashItem = await prisma.inventoryItem.create({
    data: {
      farmId: activeFarmId,
      name: 'Layer Mash Premium Stock',
      category: 'FEED',
      feedTypeId: layerMash.id,
      quantity: layerMashInvInitial,
      unit: 'kg',
      minStock: 500,
    },
  })

  const starterFeedItem = await prisma.inventoryItem.create({
    data: {
      farmId: activeFarmId,
      name: 'Starter Crumble Stock',
      category: 'FEED',
      feedTypeId: starterFeed.id,
      quantity: starterFeedInvInitial,
      unit: 'kg',
      minStock: 300,
    },
  })

  const broilerFinisherItem = await prisma.inventoryItem.create({
    data: {
      farmId: activeFarmId,
      name: 'Broiler Finisher Stock',
      category: 'FEED',
      feedTypeId: broilerFinisher.id,
      quantity: broilerFinisherInvInitial,
      unit: 'kg',
      minStock: 250,
    },
  })

  const eggStockItem = await prisma.inventoryItem.create({
    data: {
      farmId: activeFarmId,
      name: 'Egg Inventory Stock',
      category: 'EGGS',
      quantity: 0, // Will be computed
      unit: 'eggs',
      minStock: 300,
    },
  })

  const tylosinItem = await prisma.inventoryItem.create({
    data: {
      farmId: activeFarmId,
      name: 'Tylosin Soluble Powder',
      category: 'MEDICINE',
      quantity: 10,
      unit: 'bottles',
      minStock: 2,
      expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // 6 months from now
    },
  })

  const feedersItem = await prisma.inventoryItem.create({
    data: {
      farmId: activeFarmId,
      name: 'Automated Hanging Feeders',
      category: 'EQUIPMENT',
      quantity: 15,
      unit: 'units',
      minStock: 4,
    },
  })

  // 4. Create Flocks
  console.log('Seeding flocks...')
  const flockA = await prisma.flock.create({
    data: {
      farmId: activeFarmId,
      name: 'Laying Flock Coop A',
      breed: 'Isa Brown',
      arrivalDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // 90 days ago
      quantity: 1000,
      currentQuantity: 988, // 12 mortalities total
      status: 'LAYING',
      notes: 'Excellent laying birds. Kept in Coop A.',
    },
  })

  const flockB = await prisma.flock.create({
    data: {
      farmId: activeFarmId,
      name: 'Broiler Flock Coop B',
      breed: 'Cobb 500',
      arrivalDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
      quantity: 500,
      currentQuantity: 446, // 4 mortalities, 50 sold
      status: 'GROWING',
      notes: 'Rapid weight gain. Handled in Coop B.',
    },
  })

  // 5. Create Mortality Logs
  console.log('Seeding mortality logs...')
  // Flock A mortalities
  await prisma.mortalityLog.createMany({
    data: [
      { flockId: flockA.id, date: new Date(Date.now() - 80 * 24 * 60 * 60 * 1000), count: 3, reason: 'Smothering' },
      { flockId: flockA.id, date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), count: 2, reason: 'Predation stress' },
      { flockId: flockA.id, date: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000), count: 2, reason: 'Heat exhaustion' },
      { flockId: flockA.id, date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), count: 2, reason: 'Egg peritonitis' },
      { flockId: flockA.id, date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), count: 1, reason: 'Natural causes' },
      { flockId: flockA.id, date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), count: 2, reason: 'Prolapse' },
    ],
  })

  // Flock B mortalities
  await prisma.mortalityLog.createMany({
    data: [
      { flockId: flockB.id, date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), count: 2, reason: 'Dehydration post arrival' },
      { flockId: flockB.id, date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), count: 2, reason: 'Sudden Death Syndrome (SDS)' },
    ],
  })

  // 6. Create Egg Production Logs (Past 14 Days)
  console.log('Seeding egg production logs (14 days)...')
  const eggProdData = [
    { daysAgo: 14, total: 880, damaged: 10 },
    { daysAgo: 13, total: 890, damaged: 8 },
    { daysAgo: 12, total: 900, damaged: 12 },
    { daysAgo: 11, total: 875, damaged: 5 },
    { daysAgo: 10, total: 895, damaged: 15 },
    { daysAgo: 9, total: 910, damaged: 10 },
    { daysAgo: 8, total: 885, damaged: 8 },
    { daysAgo: 7, total: 905, damaged: 12 },
    { daysAgo: 6, total: 890, damaged: 9 },
    { daysAgo: 5, total: 880, damaged: 10 },
    { daysAgo: 4, total: 900, damaged: 8 },
    { daysAgo: 3, total: 915, damaged: 15 },
    { daysAgo: 2, total: 895, damaged: 11 },
    { daysAgo: 1, total: 888, damaged: 8 },
  ]

  let totalNetEggsProduced = 0

  for (const prod of eggProdData) {
    const logDate = new Date(Date.now() - prod.daysAgo * 24 * 60 * 60 * 1000)
    const netEggs = prod.total - prod.damaged
    totalNetEggsProduced += netEggs

    // Create production log
    await prisma.eggProduction.create({
      data: {
        flockId: flockA.id,
        date: logDate,
        totalEggs: prod.total,
        damagedEggs: prod.damaged,
        trays: parseFloat((prod.total / 30).toFixed(2)),
      },
    })

    // Log Inventory transaction IN
    await prisma.inventoryTransaction.create({
      data: {
        itemId: eggStockItem.id,
        type: 'IN',
        quantity: netEggs,
        date: logDate,
        note: `Egg production from flock: ${flockA.name}`,
      },
    })
  }

  // 7. Create Feed Logs & Expenses (Past 14 Days)
  console.log('Seeding feed logs and associated expenses (14 days)...')
  let totalLayerMashConsumed = 0
  let totalStarterFeedConsumed = 0

  for (let i = 14; i >= 1; i--) {
    const logDate = new Date(Date.now() - i * 24 * 60 * 60 * 1000)

    // Flock A - Layer Mash
    const flockAQty = 110 // kg/day
    const flockACost = flockAQty * layerMash.costPerUnit
    totalLayerMashConsumed += flockAQty

    await prisma.feedLog.create({
      data: {
        flockId: flockA.id,
        feedTypeId: layerMash.id,
        date: logDate,
        quantity: flockAQty,
        totalCost: flockACost,
      },
    })

    await prisma.inventoryTransaction.create({
      data: {
        itemId: layerMashItem.id,
        type: 'OUT',
        quantity: flockAQty,
        date: logDate,
        note: `Daily feed for flock: ${flockA.name}`,
      },
    })

    await prisma.expense.create({
      data: {
        farmId: activeFarmId,
        date: logDate,
        category: 'FEED',
        description: `Feed consumed by flock ${flockA.name} (${flockAQty} kg Layer Mash)`,
        amount: flockACost,
      },
    })

    // Flock B - Starter Feed
    const flockBQty = 55 // kg/day
    const flockBCost = flockBQty * starterFeed.costPerUnit
    totalStarterFeedConsumed += flockBQty

    await prisma.feedLog.create({
      data: {
        flockId: flockB.id,
        feedTypeId: starterFeed.id,
        date: logDate,
        quantity: flockBQty,
        totalCost: flockBCost,
      },
    })

    await prisma.inventoryTransaction.create({
      data: {
        itemId: starterFeedItem.id,
        type: 'OUT',
        quantity: flockBQty,
        date: logDate,
        note: `Daily feed for flock: ${flockB.name}`,
      },
    })

    await prisma.expense.create({
      data: {
        farmId: activeFarmId,
        date: logDate,
        category: 'FEED',
        description: `Feed consumed by flock ${flockB.name} (${flockBQty} kg Starter)`,
        amount: flockBCost,
      },
    })
  }

  // 8. Create Vaccinations, Medications, and Disease Reports
  console.log('Seeding health and veterinary records...')
  // Flock A Newcastle vaccine (60 days ago)
  await prisma.vaccinationRecord.create({
    data: {
      flockId: flockA.id,
      date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
      vaccineName: 'Newcastle ND Lasota',
      dose: '1 dose / bird via drinking water',
      withdrawalDays: 0,
      notes: 'Routine Newcastle Disease booster vaccination.',
    },
  })

  // Flock B Tylosin Treatment (3 days ago - Active Withdrawal Period)
  const treatmentDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  await prisma.medicationLog.create({
    data: {
      flockId: flockB.id,
      date: treatmentDate,
      medicine: 'Tylosin Soluble Powder',
      dose: '100g powder per 200 Liters drinking water',
      withdrawalDays: 5,
      notes: 'Treatment for minor respiratory snicking observed in Broiler Flock B.',
    },
  })

  // Record medicine stock deduction transaction
  await prisma.inventoryTransaction.create({
    data: {
      itemId: tylosinItem.id,
      type: 'OUT',
      quantity: 1, // 1 bottle used
      date: treatmentDate,
      note: `Medication for flock: ${flockB.name}`,
    },
  })

  // Record medicine cost expense
  await prisma.expense.create({
    data: {
      farmId: activeFarmId,
      date: treatmentDate,
      category: 'MEDICINE',
      description: `Veterinary Medicine (Tylosin) for Flock ${flockB.name}`,
      amount: 45.00,
    },
  })

  // Disease Report for Broiler Flock B (5 days ago)
  await prisma.diseaseReport.create({
    data: {
      flockId: flockB.id,
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      disease: 'Respiratory Snicking',
      affectedCount: 15,
      resolved: true,
      notes: 'Symptoms resolved within 48 hours of starting Tylosin treatment.',
    },
  })

  // Add a general vaccine purchase expense (60 days ago)
  await prisma.expense.create({
    data: {
      farmId: activeFarmId,
      date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
      category: 'MEDICINE',
      description: 'Purchased Newcastle ND vaccines (5 vials x 1000 doses)',
      amount: 80.00,
    },
  })

  // 9. Create Sales & Incomes
  console.log('Seeding sale orders and invoices...')
  
  // Sale Order 1: Egg Sale (10 days ago)
  const sale1Date = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
  const sale1Trays = 150
  const sale1Eggs = sale1Trays * 30 // 4500 eggs
  const sale1Price = 4.50 // per tray
  const sale1Total = sale1Trays * sale1Price // $675.00

  const order1 = await prisma.saleOrder.create({
    data: {
      farmId: activeFarmId,
      type: 'EGGS',
      date: sale1Date,
      customerName: 'City Markets Wholesale',
      status: 'PAID',
      totalAmount: sale1Total,
      paidAmount: sale1Total,
      notes: 'Standard delivery to City Markets Warehouse #3.',
      saleItems: {
        create: [
          {
            description: 'Fresh Farm Eggs (Trays)',
            quantity: sale1Trays,
            unitPrice: sale1Price,
            amount: sale1Total,
          },
        ],
      },
    },
  })

  // Outbound transaction for eggs
  await prisma.inventoryTransaction.create({
    data: {
      itemId: eggStockItem.id,
      type: 'OUT',
      quantity: sale1Eggs,
      date: sale1Date,
      note: `Sales Order INV-${order1.id.slice(-6).toUpperCase()}`,
    },
  })

  // Add Income record
  await prisma.income.create({
    data: {
      farmId: activeFarmId,
      date: sale1Date,
      category: 'EGG_SALES',
      description: `Payment for Sale Order INV-${order1.id.slice(-6).toUpperCase()}`,
      amount: sale1Total,
    },
  })

  // Sale Order 2: Egg Sale (4 days ago)
  const sale2Date = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
  const sale2Trays = 80
  const sale2Eggs = sale2Trays * 30 // 2400 eggs
  const sale2Price = 4.80 // per tray
  const sale2Total = sale2Trays * sale2Price // $384.00

  const order2 = await prisma.saleOrder.create({
    data: {
      farmId: activeFarmId,
      type: 'EGGS',
      date: sale2Date,
      customerName: 'Sweet-Bites Bakery Coop',
      status: 'PENDING',
      totalAmount: sale2Total,
      paidAmount: 0.00,
      notes: 'Credit terms: 15 days net invoice date.',
      saleItems: {
        create: [
          {
            description: 'Fresh Grade A Eggs (Trays)',
            quantity: sale2Trays,
            unitPrice: sale2Price,
            amount: sale2Total,
          },
        ],
      },
    },
  })

  // Outbound transaction for eggs
  await prisma.inventoryTransaction.create({
    data: {
      itemId: eggStockItem.id,
      type: 'OUT',
      quantity: sale2Eggs,
      date: sale2Date,
      note: `Sales Order INV-${order2.id.slice(-6).toUpperCase()}`,
    },
  })
  
  // (No income recorded yet because it is PENDING / Unpaid)

  // Sale Order 3: Live Broiler Sale (2 days ago)
  const sale3Date = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
  const sale3Birds = 50
  const sale3Price = 7.00 // per bird
  const sale3Total = sale3Birds * sale3Price // $350.00

  const order3 = await prisma.saleOrder.create({
    data: {
      farmId: activeFarmId,
      type: 'BIRDS',
      date: sale3Date,
      customerName: 'Halal Meat Poultry Market',
      status: 'PAID',
      totalAmount: sale3Total,
      paidAmount: sale3Total,
      notes: 'Customer collected birds directly from Coop B.',
      saleItems: {
        create: [
          {
            description: 'Live Broiler Birds (Cobb 500)',
            quantity: sale3Birds,
            unitPrice: sale3Price,
            amount: sale3Total,
          },
        ],
      },
    },
  })

  // Income record for bird sale
  await prisma.income.create({
    data: {
      farmId: activeFarmId,
      date: sale3Date,
      category: 'BIRD_SALES',
      description: `Payment for Sale Order INV-${order3.id.slice(-6).toUpperCase()}`,
      amount: sale3Total,
    },
  })

  // 10. Re-calculate and synchronize final inventory item quantities
  console.log('Synchronizing inventory quantities with database logs...')

  // Synchronize Layer Mash Inventory Quantity
  const finalLayerMashQty = layerMashInvInitial - totalLayerMashConsumed
  await prisma.inventoryItem.update({
    where: { id: layerMashItem.id },
    data: { quantity: finalLayerMashQty },
  })

  // Synchronize Starter Feed Inventory Quantity
  const finalStarterQty = starterFeedInvInitial - totalStarterFeedConsumed
  await prisma.inventoryItem.update({
    where: { id: starterFeedItem.id },
    data: { quantity: finalStarterQty },
  })

  // Synchronize Egg Stock Quantity: net eggs produced (total - damaged) - sold (INV1 + INV2)
  const totalEggsSold = sale1Eggs + sale2Eggs // 4500 + 2400 = 6900
  const finalEggQty = Math.max(0, totalNetEggsProduced - totalEggsSold)
  await prisma.inventoryItem.update({
    where: { id: eggStockItem.id },
    data: { quantity: finalEggQty },
  })

  // Synchronize medicine inventory quantity
  const finalMedicineQty = 10 - 1 // 1 bottle used
  await prisma.inventoryItem.update({
    where: { id: tylosinItem.id },
    data: { quantity: finalMedicineQty },
  })

  console.log('✅ Synchronization completed:');
  console.log(`- Layer Mash Premium Stock: ${finalLayerMashQty} kg (Initial: ${layerMashInvInitial} kg)`);
  console.log(`- Chicks Starter Crumble Stock: ${finalStarterQty} kg (Initial: ${starterFeedInvInitial} kg)`);
  console.log(`- Egg Inventory Stock: ${finalEggQty} eggs (Net production: ${totalNetEggsProduced}, Sold: ${totalEggsSold})`);
  console.log(`- Tylosin medicine: ${finalMedicineQty} bottles (Initial: 10 bottles)`);

  console.log('🎉 Database seeding complete!');
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
