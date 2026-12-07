import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import { clearDatabase } from "./clear-db";

import { User, IUser } from "../models/User";
import { Category } from "../models/Category";
import { FarmerProfile } from "../models/FarmerProfile";
import { BuyerProfile } from "../models/BuyerProfile";
import { Farm } from "../models/Farm";
import { VerificationRequest } from "../models/VerificationRequest";
import {
  ProduceListing,
  SELLING_UNITS,
  QUALITY_GRADES,
  FARMING_METHODS_LIST,
  SellingUnit,
} from "../models/ProduceListing";
import { InventoryBatch } from "../models/InventoryBatch";
import { HarvestPlan } from "../models/HarvestPlan";
import { StockMovement } from "../models/StockMovement";
import { Expense, ExpenseCategory } from "../models/Expense";
import { PickupSlot } from "../models/PickupSlot";
import { BuyerRequest } from "../models/BuyerRequest";
import { Order, OrderStatus } from "../models/Order";
import { PickupBooking } from "../models/PickupBooking";
import { PaymentRecord } from "../models/PaymentRecord";
import { Review } from "../models/Review";
import { Cart } from "../models/Cart";
import { Wishlist } from "../models/Wishlist";
import { FarmerFollower } from "../models/FarmerFollower";
import { BulkPurchaseRequest } from "../models/BulkPurchaseRequest";
import { Quotation } from "../models/Quotation";
import { Negotiation } from "../models/Negotiation";
import { Conversation } from "../models/Conversation";
import { Message } from "../models/Message";
import { Dispute } from "../models/Dispute";
import { FlaggedListing, FLAG_REASONS } from "../models/FlaggedListing";
import { SupportTicket } from "../models/SupportTicket";
import { Notification } from "../models/Notification";
import { AuditLog } from "../models/AuditLog";
import { SystemSettings } from "../models/SystemSettings";

const DISTRICTS = [
  { district: "Coimbatore", town: "Pollachi", postalCode: "642001" },
  { district: "Madurai", town: "Melur", postalCode: "625106" },
  { district: "Erode", town: "Gobichettipalayam", postalCode: "638452" },
  { district: "Salem", town: "Attur", postalCode: "636102" },
];

const CROPS = [
  { title: "Fresh Roma Tomatoes", variety: "Roma VF", unit: "kg", price: 32 },
  { title: "Nendran Bananas", variety: "Nendran", unit: "bunch", price: 180 },
  { title: "Traditional Ponni Rice", variety: "White Ponni", unit: "quintal", price: 5400 },
  { title: "Erode Turmeric Fingers", variety: "Salem Local", unit: "kg", price: 165 },
  { title: "Madurai Jasmine Buds", variety: "Malligai", unit: "kg", price: 420 },
  { title: "Pollachi Tender Coconuts", variety: "West Coast Tall", unit: "dozen", price: 360 },
  { title: "Red Shallots (Small Onion)", variety: "Co-4", unit: "kg", price: 68 },
  { title: "Farm Fresh Country Eggs", variety: "Aseel Free-Range", unit: "dozen", price: 150 },
  { title: "Organic Groundnut Pods", variety: "TMV-7", unit: "kg", price: 110 },
  { title: "Drumsticks (Moringa)", variety: "PKM-1", unit: "kg", price: 75 },
];

const DAY_MS = 86_400_000;

async function seed() {
  const shouldClear = process.argv.includes("--clear");

  await connectDB();

  if (shouldClear) {
    console.log("Clearing existing database before seeding...");
    await clearDatabase({ silent: false });
  }

  const adminHash = await bcrypt.hash("Admin@123", 10);
  const demoHash = await bcrypt.hash("FarmGate@123", 10);

  // 1. Users: 1 Super Admin, 2 Farmers, 2 Buyers
  const admin = await User.findOneAndUpdate(
    { email: "admin@gmail.com" },
    {
      name: "Super Admin",
      email: "admin@gmail.com",
      passwordHash: adminHash,
      role: "admin",
      phone: "+91-9000000000",
      location: { district: "Coimbatore", town: "RS Puram", address: "Admin HQ, Coimbatore" },
      accountStatus: "active",
    },
    { upsert: true, new: true }
  );

  const farmers: IUser[] = [];
  const farmerConfigs = [
    {
      name: "Demo Farmer 1",
      email: "farmer1@farmgate.local",
      farmName: "Pollachi Green Valley Farm",
      phone: "+91-9000010001",
      loc: DISTRICTS[0],
    },
    {
      name: "Demo Farmer 2",
      email: "farmer2@farmgate.local",
      farmName: "Madurai Heritage Harvest Farm",
      phone: "+91-9000010002",
      loc: DISTRICTS[1],
    },
  ];
  for (const cfg of farmerConfigs) {
    const f = await User.findOneAndUpdate(
      { email: cfg.email },
      {
        name: cfg.name,
        email: cfg.email,
        passwordHash: demoHash,
        role: "farmer",
        farmName: cfg.farmName,
        phone: cfg.phone,
        location: {
          district: cfg.loc.district,
          town: cfg.loc.town,
          address: `${cfg.farmName}, ${cfg.loc.town}`,
        },
        accountStatus: "active",
      },
      { upsert: true, new: true }
    );
    farmers.push(f);
  }

  const buyers: IUser[] = [];
  const buyerConfigs = [
    {
      name: "Demo Buyer 1",
      email: "buyer1@farmgate.local",
      phone: "+91-9000020001",
      loc: DISTRICTS[0],
    },
    {
      name: "Demo Buyer 2",
      email: "buyer2@farmgate.local",
      phone: "+91-9000020002",
      loc: DISTRICTS[1],
    },
  ];
  for (const cfg of buyerConfigs) {
    const b = await User.findOneAndUpdate(
      { email: cfg.email },
      {
        name: cfg.name,
        email: cfg.email,
        passwordHash: demoHash,
        role: "buyer",
        phone: cfg.phone,
        location: {
          district: cfg.loc.district,
          town: cfg.loc.town,
          address: `Market Road, ${cfg.loc.town}`,
        },
        accountStatus: "active",
      },
      { upsert: true, new: true }
    );
    buyers.push(b);
  }

  // 2. Category (8 categories)
  const categoryDefs = [
    { name: "Vegetables", slug: "vegetables", description: "Fresh seasonal farm vegetables", isActive: true },
    { name: "Fruits", slug: "fruits", description: "Orchard and tropical fruits", isActive: true },
    { name: "Grains & Pulses", slug: "grains-pulses", description: "Rice, millets, and lentils", isActive: true },
    { name: "Herbs & Spices", slug: "herbs-spices", description: "Turmeric, curry leaves, and spices", isActive: true },
    { name: "Flowers", slug: "flowers", description: "Fresh garland and market flowers", isActive: true },
    { name: "Nuts & Seeds", slug: "nuts-seeds", description: "Groundnuts, sesame, and coconuts", isActive: true },
    { name: "Dairy & Eggs", slug: "dairy-eggs", description: "Farm milk, ghee, and country eggs", isActive: true },
    { name: "Organic Honey & Oils", slug: "organic-honey-oils", description: "Cold-pressed oils & wild honey", isActive: true },
  ];

  const categories = [];
  for (const cat of categoryDefs) {
    categories.push(
      await Category.findOneAndUpdate({ slug: cat.slug }, cat, { upsert: true, new: true })
    );
  }

  // 3. FarmerProfile (for both farmers)
  for (let i = 0; i < farmers.length; i++) {
    const farmer = farmers[i];
    const isFirst = i === 0;
    await FarmerProfile.findOneAndUpdate(
      { userId: farmer._id },
      {
        userId: farmer._id,
        bio: isFirst
          ? "Certified organic grower specializing in vegetables, tender coconuts, and turmeric."
          : "Traditional integrated farm producing Ponni rice, jasmine buds, and country eggs.",
        farmingExperience: isFirst ? 12 : 8,
        specializations: isFirst
          ? ["Fresh Roma Tomatoes", "Pollachi Tender Coconuts", "Erode Turmeric Fingers"]
          : ["Traditional Ponni Rice", "Madurai Jasmine Buds", "Nendran Bananas"],
        farmingMethods: isFirst ? "organic" : "integrated",
        totalFarmArea: isFirst ? 14.5 : 9.0,
        farmAreaUnit: "acres",
        bankAccountName: farmer.name,
        upiId: `farmer${i + 1}@okicici`,
        isPublicProfile: true,
        avgRating: isFirst ? 4.8 : 4.6,
        totalReviews: isFirst ? 4 : 2,
        totalSales: isFirst ? 28 : 16,
        verificationStatus: isFirst ? "approved" : "pending",
        ...(isFirst ? { verifiedAt: new Date(Date.now() - 15 * DAY_MS), verifiedBy: admin._id } : {}),
      },
      { upsert: true, new: true }
    );
  }

  // 4. BuyerProfile (for both buyers)
  const buyerTypes = ["retailer", "restaurant"] as const;
  for (let i = 0; i < buyers.length; i++) {
    const buyer = buyers[i];
    await BuyerProfile.findOneAndUpdate(
      { userId: buyer._id },
      {
        userId: buyer._id,
        buyerType: buyerTypes[i],
        businessName: i === 0 ? "Coimbatore Fresh Mart" : "Madurai Spice Kitchen",
        gstNumber: `33AABCU${1000 + i}R1Z5`,
        preferredCategories: [categories[0]._id, categories[1]._id, categories[3]._id],
        preferredDistricts: [DISTRICTS[i].district],
        totalOrders: i === 0 ? 6 : 4,
        totalSpent: i === 0 ? 18500 : 9400,
        avgOrderValue: i === 0 ? 3080 : 2350,
        isVerifiedBusiness: true,
      },
      { upsert: true, new: true }
    );
  }

  // 5. Farm (3 farms across the 2 farmers)
  let farms = await Farm.find().sort({ createdAt: 1 });
  if (farms.length === 0) {
    await Farm.insertMany([
      {
        farmerId: farmers[0]._id,
        farmName: "Pollachi Green Valley Farm",
        description: "Primary organic vegetable and coconut orchard in Pollachi.",
        district: "Coimbatore",
        state: "Tamil Nadu",
        postalCode: "642001",
        fullAddress: "Survey No. 104, Pollachi, Coimbatore",
        farmSize: 10,
        farmSizeUnit: "acres",
        cropCategories: [categories[0]._id, categories[5]._id, categories[3]._id],
        farmingMethods: ["organic", "natural"],
        photos: ["/images/farmer-banner.jpg"],
        certifications: [
          {
            name: "Tamil Nadu Organic Certification",
            issuedBy: "TNOCD",
            validUntil: new Date(Date.now() + 365 * DAY_MS),
            documentUrl: "/images/farmer-banner.jpg",
          },
        ],
        isPrimary: true,
      },
      {
        farmerId: farmers[0]._id,
        farmName: "Erode Turmeric Block",
        description: "Secondary spice and groundnut plot near Gobichettipalayam.",
        district: "Erode",
        state: "Tamil Nadu",
        postalCode: "638452",
        fullAddress: "Plot 22, Gobichettipalayam, Erode",
        farmSize: 4.5,
        farmSizeUnit: "acres",
        cropCategories: [categories[3]._id, categories[5]._id],
        farmingMethods: ["organic"],
        photos: ["/images/hero-harvest.jpg"],
        certifications: [],
        isPrimary: false,
      },
      {
        farmerId: farmers[1]._id,
        farmName: "Madurai Heritage Harvest Farm",
        description: "Traditional Ponni paddy, jasmine, and banana farm in Melur.",
        district: "Madurai",
        state: "Tamil Nadu",
        postalCode: "625106",
        fullAddress: "Survey No. 88, Melur, Madurai",
        farmSize: 9,
        farmSizeUnit: "acres",
        cropCategories: [categories[1]._id, categories[2]._id, categories[4]._id],
        farmingMethods: ["integrated"],
        photos: ["/images/farmer-banner.jpg"],
        certifications: [
          {
            name: "GAP Good Agricultural Practices",
            issuedBy: "AgriDept TN",
            validUntil: new Date(Date.now() + 300 * DAY_MS),
            documentUrl: "/images/farmer-banner.jpg",
          },
        ],
        isPrimary: true,
      },
    ]);
    farms = await Farm.find().sort({ createdAt: 1 });
  }

  // 6. VerificationRequest (4 requests across both farmers)
  if ((await VerificationRequest.countDocuments()) === 0) {
    await VerificationRequest.insertMany([
      {
        farmerId: farmers[0]._id,
        farmId: farms[0]._id,
        status: "approved",
        submittedDocuments: [
          { docType: "id_proof", docUrl: "/images/farmer-banner.jpg", uploadedAt: new Date(Date.now() - 18 * DAY_MS) },
          { docType: "land_record", docUrl: "/images/hero-harvest.jpg", uploadedAt: new Date(Date.now() - 18 * DAY_MS) },
        ],
        farmerNotes: "Submitting organic farm certification and land patta for Pollachi Green Valley Farm.",
        adminNotes: "All documents verified and approved.",
        reviewedBy: admin._id,
        reviewedAt: new Date(Date.now() - 15 * DAY_MS),
        statusHistory: [
          {
            status: "pending",
            changedBy: farmers[0]._id,
            changedByRole: "farmer",
            note: "Initial submission",
            changedAt: new Date(Date.now() - 18 * DAY_MS),
          },
          {
            status: "approved",
            changedBy: admin._id,
            changedByRole: "admin",
            note: "Verified by Super Admin",
            changedAt: new Date(Date.now() - 15 * DAY_MS),
          },
        ],
      },
      {
        farmerId: farmers[0]._id,
        farmId: farms[1]._id,
        status: "info_requested",
        submittedDocuments: [
          { docType: "farm_photo", docUrl: "/images/hero-harvest.jpg", uploadedAt: new Date(Date.now() - 4 * DAY_MS) },
        ],
        farmerNotes: "Verification for secondary Erode Turmeric Block.",
        requestedInfoDetails: "Please upload the Erode land tax receipt.",
        statusHistory: [],
      },
      {
        farmerId: farmers[1]._id,
        farmId: farms[2]._id,
        status: "pending",
        submittedDocuments: [
          { docType: "id_proof", docUrl: "/images/farmer-banner.jpg", uploadedAt: new Date(Date.now() - 2 * DAY_MS) },
          { docType: "certificate", docUrl: "/images/produce-showcase.jpg", uploadedAt: new Date(Date.now() - 2 * DAY_MS) },
        ],
        farmerNotes: "Requesting farm verification for Madurai Heritage Harvest Farm.",
        statusHistory: [],
      },
    ]);
  }

  // 7. ProduceListing (16 active listings: 8 for farmer1, 8 for farmer2)
  let listings = await ProduceListing.find().sort({ createdAt: 1 });
  if (listings.length === 0) {
    const toCreate = [];
    for (let i = 0; i < 16; i++) {
      const farmer = farmers[i % 2];
      const category = categories[i % categories.length];
      const crop = CROPS[i % CROPS.length];
      const loc = DISTRICTS[i % DISTRICTS.length];
      const unit: SellingUnit = SELLING_UNITS.includes(crop.unit as SellingUnit)
        ? (crop.unit as SellingUnit)
        : "kg";
      const qty = 80 + (i % 5) * 25;

      toCreate.push({
        farmerId: farmer._id,
        categoryId: category._id,
        title: `${crop.title}${i >= 10 ? " (Lot B)" : ""}`,
        cropVariety: crop.variety,
        description: `Freshly harvested ${crop.title} (${crop.variety}) from ${farmer.farmName} in ${loc.town}, ${loc.district}.`,
        photos: ["/images/produce-showcase.jpg"],
        sellingUnit: unit,
        initialQuantity: qty,
        availableQuantity: qty - 10,
        askingPrice: crop.price + (i % 4) * 3,
        minimumOrderQuantity: 1,
        harvestDate: new Date(Date.now() - (i % 5) * DAY_MS),
        availabilityEndDate: new Date(Date.now() + 20 * DAY_MS),
        qualityGrade: QUALITY_GRADES[i % QUALITY_GRADES.length],
        farmingMethod: FARMING_METHODS_LIST[i % FARMING_METHODS_LIST.length],
        pickupLocation: {
          district: loc.district,
          town: loc.town,
          instructions: "Farm-gate pickup between 7 AM and 11 AM.",
        },
        status: "active",
      });
    }
    await ProduceListing.insertMany(toCreate);
    listings = await ProduceListing.find().sort({ createdAt: 1 });
  }

  // 8. InventoryBatch (8 batches: 4 for farmer1, 4 for farmer2)
  let batches = await InventoryBatch.find().sort({ createdAt: 1 });
  if (batches.length === 0) {
    const batchDocs = listings.slice(0, 8).map((listing, i) => ({
      farmerId: listing.farmerId,
      listingId: listing._id,
      batchNumber: `FGC-BTH-${1001 + i}`,
      batchSource: i % 2 === 0 ? "harvest" : "adjustment",
      totalQuantity: listing.initialQuantity,
      availableQuantity: listing.availableQuantity,
      reservedQuantity: 5,
      soldQuantity: 10,
      damagedQuantity: i % 2,
      wastageQuantity: 1,
      sellingUnit: listing.sellingUnit,
      harvestDate: listing.harvestDate,
      expiryDate: new Date(Date.now() + 18 * DAY_MS),
      notes: `Batch for ${listing.title}`,
      isActive: true,
    }));
    await InventoryBatch.insertMany(batchDocs);
    batches = await InventoryBatch.find().sort({ createdAt: 1 });
  }

  // 9. HarvestPlan (6 plans: 3 for farmer1, 3 for farmer2)
  let harvestPlans = await HarvestPlan.find().sort({ createdAt: 1 });
  if (harvestPlans.length === 0) {
    const hpStatuses = ["planned", "in_progress", "harvested", "planned", "delayed", "harvested"] as const;
    const hpDocs = [];
    for (let i = 0; i < 6; i++) {
      const farmer = farmers[i % 2];
      const farm = i % 2 === 0 ? farms[0] : farms[2];
      const listing = listings[i];
      const crop = CROPS[i];
      const status = hpStatuses[i];
      hpDocs.push({
        farmerId: farmer._id,
        farmId: farm._id,
        listingId: listing._id,
        cropName: crop.title,
        cropVariety: crop.variety,
        categoryId: listing.categoryId,
        plannedHarvestDate: new Date(Date.now() + (i + 2) * DAY_MS),
        ...(status === "harvested" ? { actualHarvestDate: new Date(), actualQuantity: 140 } : {}),
        estimatedQuantity: 120 + i * 20,
        sellingUnit: crop.unit,
        status,
        ...(status === "delayed" ? { delayReason: "Light rain delayed morning harvest by 1 day." } : {}),
        harvestNotes: `Harvest schedule for ${crop.title}.`,
        weatherConditions: "Clear morning, 27C",
        fieldLocation: `Block ${i + 1}`,
        hasBeenConvertedToInventory: status === "harvested",
        ...(status === "harvested" ? { convertedBatchId: batches[i]._id } : {}),
      });
    }
    await HarvestPlan.insertMany(hpDocs);
    harvestPlans = await HarvestPlan.find().sort({ createdAt: 1 });
  }

  // 10. StockMovement (10 movements across both farmers)
  if ((await StockMovement.countDocuments()) === 0) {
    const mTypes = ["harvest_in", "reserved", "sold", "adjustment_in", "damaged"] as const;
    const smDocs = batches.map((batch, i) => ({
      farmerId: batch.farmerId,
      listingId: batch.listingId,
      batchId: batch._id,
      movementType: mTypes[i % mTypes.length],
      quantity: 5 + (i % 4),
      previousQuantity: 60,
      newQuantity: i % 2 === 0 ? 65 : 55,
      reason: `Seeded ${mTypes[i % mTypes.length]} movement`,
      referenceType: mTypes[i % mTypes.length] === "harvest_in" ? "harvest" : "order",
      performedBy: batch.farmerId,
      performedByRole: "farmer",
    }));
    await StockMovement.insertMany(smDocs);
  }

  // 11. Expense (8 expenses: 4 for farmer1, 4 for farmer2)
  if ((await Expense.countDocuments()) === 0) {
    const expCats: ExpenseCategory[] = [
      "seeds",
      "fertilizer",
      "irrigation",
      "labor",
      "transport",
      "packaging",
      "equipment",
      "storage",
    ];
    const expDocs = expCats.map((cat, i) => ({
      farmerId: farmers[i % 2]._id,
      listingId: listings[i]._id,
      expenseCategory: cat,
      description: `${cat.charAt(0).toUpperCase() + cat.slice(1)} cost for ${listings[i].title}`,
      amount: 600 + i * 250,
      currency: "INR",
      expenseDate: new Date(Date.now() - (i + 1) * DAY_MS),
      relatedHarvestPlan: harvestPlans[i % harvestPlans.length]._id,
    }));
    await Expense.insertMany(expDocs);
  }

  // 12. PickupSlot (8 slots: 4 for farmer1, 4 for farmer2)
  let pickupSlots = await PickupSlot.find().sort({ createdAt: 1 });
  if (pickupSlots.length === 0) {
    const slotDocs = [];
    for (let i = 0; i < 8; i++) {
      const farmer = farmers[i % 2];
      const loc = DISTRICTS[i % 2];
      slotDocs.push({
        farmerId: farmer._id,
        slotDate: new Date(Date.now() + ((i % 4) + 1) * DAY_MS),
        startTime: i % 2 === 0 ? "07:30" : "16:00",
        endTime: i % 2 === 0 ? "10:30" : "18:30",
        location: `${loc.town} Main Farm Gate`,
        district: loc.district,
        instructions: "Call farmer 15 minutes before arrival.",
        maxCapacity: 10,
        bookedCount: i < 4 ? 1 : 0,
        isActive: true,
      });
    }
    await PickupSlot.insertMany(slotDocs);
    pickupSlots = await PickupSlot.find().sort({ createdAt: 1 });
  }

  // 13. BuyerRequest & 14. Order (rich multi-month & multi-status orders for buyer1, buyer2, farmer1, farmer2)
  let orders = await Order.find().sort({ createdAt: 1 });
  if (orders.length === 0) {
    // 6 orders for buyer1 + 4 orders for buyer2 across both farmers and multiple dates
    const orderSpecs: {
      buyerIdx: number;
      listingIdx: number;
      qty: number;
      status: OrderStatus;
      daysAgo: number;
    }[] = [
      // Buyer 1 (6 orders covering all statuses & multiple months)
      { buyerIdx: 0, listingIdx: 0, qty: 10, status: "completed", daysAgo: 62 },
      { buyerIdx: 0, listingIdx: 1, qty: 4, status: "completed", daysAgo: 34 },
      { buyerIdx: 0, listingIdx: 3, qty: 6, status: "collected", daysAgo: 12 },
      { buyerIdx: 0, listingIdx: 4, qty: 3, status: "ready", daysAgo: 2 },
      { buyerIdx: 0, listingIdx: 6, qty: 8, status: "preparing", daysAgo: 1 },
      { buyerIdx: 0, listingIdx: 8, qty: 5, status: "confirmed", daysAgo: 0 },
      // Buyer 2 (4 orders across both farmers & multiple dates)
      { buyerIdx: 1, listingIdx: 2, qty: 2, status: "completed", daysAgo: 40 },
      { buyerIdx: 1, listingIdx: 5, qty: 5, status: "collected", daysAgo: 5 },
      { buyerIdx: 1, listingIdx: 7, qty: 4, status: "ready", daysAgo: 1 },
      { buyerIdx: 1, listingIdx: 9, qty: 6, status: "cancelled", daysAgo: 3 },
    ];

    const createdOrders = [];
    for (let i = 0; i < orderSpecs.length; i++) {
      const spec = orderSpecs[i];
      const listing = listings[spec.listingIdx];
      const buyer = buyers[spec.buyerIdx];
      const farmerId = listing.farmerId;
      const orderDate = new Date(Date.now() - spec.daysAgo * DAY_MS);

      const reqDoc = await BuyerRequest.create({
        listingId: listing._id,
        buyerId: buyer._id,
        farmerId,
        requestedQuantity: spec.qty,
        unitPriceSnapshot: listing.askingPrice,
        quotedTotal: spec.qty * listing.askingPrice,
        preferredPickupWindow: "Morning 8 AM - 10 AM",
        buyerNotes: "Please pack fresh harvest in crates.",
        status: "accepted",
        createdAt: orderDate,
        updatedAt: orderDate,
      });

      const order = await Order.create({
        orderNumber: `FGC-DEMO-${2001 + i}`,
        requestId: reqDoc._id,
        listingId: listing._id,
        buyerId: buyer._id,
        farmerId,
        quantity: spec.qty,
        sellingUnit: listing.sellingUnit,
        unitPrice: listing.askingPrice,
        totalAmount: spec.qty * listing.askingPrice,
        pickupDetails: {
          location: `${listing.pickupLocation.town}, ${listing.pickupLocation.district}`,
          scheduledSlot: "Morning 8 AM - 10 AM",
          instructions: listing.pickupLocation.instructions,
        },
        status: spec.status,
        stockRestored: spec.status === "cancelled",
        statusHistory: [
          {
            status: spec.status,
            note: `Order ${spec.status} at farm gate.`,
            changedBy: farmerId,
            changedByRole: "farmer",
            changedAt: orderDate,
          },
        ],
        createdAt: orderDate,
        updatedAt: orderDate,
      });
      createdOrders.push(order);
    }

    // Pending & rejected requests for buyer1, buyer2, farmer1, farmer2
    await BuyerRequest.insertMany([
      {
        listingId: listings[10]._id,
        buyerId: buyers[0]._id,
        farmerId: listings[10].farmerId,
        requestedQuantity: 10,
        unitPriceSnapshot: listings[10].askingPrice,
        quotedTotal: 10 * listings[10].askingPrice,
        preferredPickupWindow: "Tomorrow 8 AM - 10 AM",
        buyerNotes: "Need Grade A tomatoes for retail counter.",
        status: "pending",
      },
      {
        listingId: listings[11]._id,
        buyerId: buyers[0]._id,
        farmerId: listings[11].farmerId,
        requestedQuantity: 5,
        unitPriceSnapshot: listings[11].askingPrice,
        quotedTotal: 5 * listings[11].askingPrice,
        preferredPickupWindow: "Weekend Morning",
        buyerNotes: "Please confirm bunch weight.",
        status: "pending",
      },
      {
        listingId: listings[12]._id,
        buyerId: buyers[1]._id,
        farmerId: listings[12].farmerId,
        requestedQuantity: 3,
        unitPriceSnapshot: listings[12].askingPrice,
        quotedTotal: 3 * listings[12].askingPrice,
        preferredPickupWindow: "Friday 4 PM",
        status: "pending",
      },
      {
        listingId: listings[13]._id,
        buyerId: buyers[1]._id,
        farmerId: listings[13].farmerId,
        requestedQuantity: 4,
        unitPriceSnapshot: listings[13].askingPrice,
        quotedTotal: 4 * listings[13].askingPrice,
        status: "rejected",
        rejectionReason: "Current lot already reserved.",
      },
    ]);

    orders = createdOrders;
  }

  // 15. PickupBooking (for every order)
  if ((await PickupBooking.countDocuments()) === 0) {
    const bookingDocs = orders.map((order, i) => {
      const bookingStatus =
        order.status === "collected" || order.status === "completed"
          ? "collected"
          : order.status === "ready"
          ? "ready"
          : order.status === "cancelled"
          ? "cancelled"
          : "scheduled";
      return {
        orderId: order._id,
        pickupSlotId: pickupSlots[i % pickupSlots.length]._id,
        buyerId: order.buyerId,
        farmerId: order.farmerId,
        pickupCode: `FGC${String(101 + i)}`,
        qrCodeData: JSON.stringify({ orderNumber: order.orderNumber, code: `FGC${String(101 + i)}` }),
        status: bookingStatus,
        scheduledDate: new Date(Date.now() + DAY_MS),
        ...(bookingStatus === "collected"
          ? { collectedAt: new Date(), collectedBy: order.buyerId, isCodeUsed: true }
          : { isCodeUsed: false }),
        codeExpiresAt: new Date(Date.now() + 7 * DAY_MS),
        verificationNotes: "Farm-gate pickup slot",
      };
    });
    await PickupBooking.insertMany(bookingDocs);
  }

  // 16. PaymentRecord (for every order)
  if ((await PaymentRecord.countDocuments()) === 0) {
    const payMethods = ["upi", "cash_on_pickup", "bank_transfer"] as const;
    const payDocs = orders.map((order, i) => {
      const pStatus =
        order.status === "completed" || order.status === "collected"
          ? "verified"
          : order.status === "cancelled"
          ? "refunded"
          : order.status === "ready"
          ? "submitted"
          : "pending";
      return {
        orderId: order._id,
        buyerId: order.buyerId,
        farmerId: order.farmerId,
        amount: order.totalAmount,
        currency: "INR",
        paymentMethod: payMethods[i % payMethods.length],
        paymentStatus: pStatus,
        referenceNumber: `REF-FGC-${3001 + i}`,
        transactionId: pStatus === "verified" || pStatus === "submitted" ? `TXN${900001 + i}` : undefined,
        submittedAt: pStatus !== "pending" ? new Date(Date.now() - DAY_MS) : undefined,
        verifiedAt: pStatus === "verified" ? new Date() : undefined,
        verifiedBy: pStatus === "verified" ? order.farmerId : undefined,
        refundAmount: pStatus === "refunded" ? order.totalAmount : 0,
        refundedAt: pStatus === "refunded" ? new Date() : undefined,
        refundReason: pStatus === "refunded" ? "Order cancelled before pickup" : undefined,
      };
    });
    await PaymentRecord.insertMany(payDocs);
  }

  // 17. Review (for collected/completed orders)
  if ((await Review.countDocuments()) === 0) {
    const reviewable = orders.filter(
      (o) => o.status === "collected" || o.status === "completed"
    );
    await Review.insertMany(
      reviewable.map((order) => ({
        orderId: order._id,
        listingId: order.listingId,
        farmerId: order.farmerId,
        buyerId: order.buyerId,
        overallRating: 5,
        qualityRating: 5,
        freshnessRating: 5,
        farmerServiceRating: 5,
        title: "Fresh farm-gate harvest",
        comment: "Top quality produce and smooth pickup at the farm gate.",
        isVerifiedPurchase: true,
        helpfulCount: 2,
      }))
    );
  }

  // 18. Cart (for both buyers)
  for (let i = 0; i < buyers.length; i++) {
    const buyer = buyers[i];
    const items = [listings[i * 2], listings[i * 2 + 1], listings[i * 2 + 4]].map((l, idx) => ({
      listingId: l._id,
      farmerId: l.farmerId,
      quantity: idx + 2,
      sellingUnit: l.sellingUnit,
      priceAtAdd: l.askingPrice,
      addedAt: new Date(),
    }));
    await Cart.findOneAndUpdate(
      { buyerId: buyer._id },
      {
        buyerId: buyer._id,
        items,
        totalItems: items.reduce((s, it) => s + it.quantity, 0),
        lastUpdated: new Date(),
      },
      { upsert: true, new: true }
    );
  }

  // 19. Wishlist (for both buyers)
  for (let i = 0; i < buyers.length; i++) {
    const buyer = buyers[i];
    await Wishlist.findOneAndUpdate(
      { buyerId: buyer._id },
      {
        buyerId: buyer._id,
        items: [
          { listingId: listings[i + 6]._id, addedAt: new Date(), notifyOnRestock: true, notifyOnPriceChange: true },
          { listingId: listings[i + 8]._id, addedAt: new Date(), notifyOnRestock: false, notifyOnPriceChange: true },
          { listingId: listings[i + 10]._id, addedAt: new Date(), notifyOnRestock: true, notifyOnPriceChange: false },
        ],
      },
      { upsert: true, new: true }
    );
  }

  // 20. FarmerFollower (buyer1 follows both farmers; buyer2 follows farmer1 & farmer2)
  for (const buyer of buyers) {
    for (const farmer of farmers) {
      await FarmerFollower.findOneAndUpdate(
        { buyerId: buyer._id, farmerId: farmer._id },
        {
          buyerId: buyer._id,
          farmerId: farmer._id,
          notifyOnNewListing: true,
          notifyOnRestock: true,
          followedAt: new Date(Date.now() - 5 * DAY_MS),
        },
        { upsert: true, new: true }
      );
    }
  }

  // 21. BulkPurchaseRequest, 22. Quotation, 23. Negotiation
  if ((await BulkPurchaseRequest.countDocuments()) === 0) {
    const bulkRequests = await BulkPurchaseRequest.insertMany([
      {
        buyerId: buyers[0]._id,
        categoryId: categories[0]._id,
        productDescription: "Bulk Roma Tomatoes for weekly retail supply",
        requiredQuantity: 250,
        requiredUnit: "kg",
        requiredByDate: new Date(Date.now() + 7 * DAY_MS),
        targetPricePerUnit: 30,
        location: "Pollachi",
        district: "Coimbatore",
        status: "receiving_quotes",
        receivedQuotations: 1,
        expiresAt: new Date(Date.now() + 14 * DAY_MS),
      },
      {
        buyerId: buyers[0]._id,
        categoryId: categories[3]._id,
        productDescription: "Bulk Erode Turmeric Fingers (Grade A)",
        requiredQuantity: 150,
        requiredUnit: "kg",
        requiredByDate: new Date(Date.now() + 10 * DAY_MS),
        targetPricePerUnit: 160,
        location: "Coimbatore",
        district: "Coimbatore",
        status: "open",
        receivedQuotations: 0,
        expiresAt: new Date(Date.now() + 14 * DAY_MS),
      },
      {
        buyerId: buyers[1]._id,
        categoryId: categories[2]._id,
        productDescription: "Bulk Traditional Ponni Rice for restaurant",
        requiredQuantity: 20,
        requiredUnit: "quintal",
        requiredByDate: new Date(Date.now() + 12 * DAY_MS),
        targetPricePerUnit: 5200,
        location: "Melur",
        district: "Madurai",
        status: "completed",
        receivedQuotations: 1,
        expiresAt: new Date(Date.now() + 20 * DAY_MS),
      },
    ]);

    const quotations = await Quotation.insertMany([
      {
        bulkRequestId: bulkRequests[0]._id,
        farmerId: farmers[0]._id,
        buyerId: buyers[0]._id,
        listingId: listings[0]._id,
        quotedQuantity: 250,
        quotedUnit: "kg",
        unitPrice: 31,
        totalPrice: 250 * 31,
        validUntil: new Date(Date.now() + 7 * DAY_MS),
        deliveryTerms: "Farm-gate pickup with ventilated crates.",
        status: "viewed",
        viewedAt: new Date(),
      },
      {
        bulkRequestId: bulkRequests[2]._id,
        farmerId: farmers[1]._id,
        buyerId: buyers[1]._id,
        listingId: listings[2]._id,
        quotedQuantity: 20,
        quotedUnit: "quintal",
        unitPrice: 5250,
        totalPrice: 20 * 5250,
        validUntil: new Date(Date.now() + 10 * DAY_MS),
        deliveryTerms: "Direct farm loading at Melur.",
        status: "accepted",
        viewedAt: new Date(Date.now() - 2 * DAY_MS),
        respondedAt: new Date(Date.now() - DAY_MS),
      },
    ]);

    await BulkPurchaseRequest.updateOne(
      { _id: bulkRequests[2]._id },
      { $set: { selectedQuotationId: quotations[1]._id } }
    );

    await Negotiation.insertMany([
      {
        quotationId: quotations[0]._id,
        bulkRequestId: bulkRequests[0]._id,
        farmerId: farmers[0]._id,
        buyerId: buyers[0]._id,
        rounds: [
          {
            roundNumber: 1,
            initiatedBy: farmers[0]._id,
            initiatedByRole: "farmer",
            action: "quotation",
            offeredQuantity: 250,
            offeredUnit: "kg",
            offeredUnitPrice: 31,
            offeredTotal: 7750,
            message: "Fresh lot available at 31/kg.",
            createdAt: new Date(Date.now() - DAY_MS),
          },
        ],
        currentStatus: "active",
      },
      {
        quotationId: quotations[1]._id,
        bulkRequestId: bulkRequests[2]._id,
        farmerId: farmers[1]._id,
        buyerId: buyers[1]._id,
        rounds: [
          {
            roundNumber: 1,
            initiatedBy: farmers[1]._id,
            initiatedByRole: "farmer",
            action: "quotation",
            offeredQuantity: 20,
            offeredUnit: "quintal",
            offeredUnitPrice: 5300,
            offeredTotal: 106000,
            message: "Initial bulk quote.",
            createdAt: new Date(Date.now() - 2 * DAY_MS),
          },
          {
            roundNumber: 2,
            initiatedBy: buyers[1]._id,
            initiatedByRole: "buyer",
            action: "accepted",
            offeredQuantity: 20,
            offeredUnit: "quintal",
            offeredUnitPrice: 5250,
            offeredTotal: 105000,
            message: "Agreed at 5250/quintal.",
            createdAt: new Date(Date.now() - DAY_MS),
          },
        ],
        currentStatus: "completed",
        finalPrice: 105000,
        finalQuantity: 20,
        completedAt: new Date(Date.now() - DAY_MS),
      },
    ]);
  }

  // 24. Conversation & 25. Message (between buyer1/buyer2 and farmer1/farmer2)
  if ((await Conversation.countDocuments()) === 0) {
    const convDocs = [orders[2], orders[3], orders[6], orders[7]].map((order, i) => ({
      participants: [order.buyerId, order.farmerId],
      orderId: order._id,
      lastMessage: "Confirmed, see you at the farm gate tomorrow morning!",
      lastMessageAt: new Date(),
      lastMessageBy: order.farmerId,
      unreadCounts: [
        { userId: order.buyerId, count: i % 2 },
        { userId: order.farmerId, count: 0 },
      ],
      isActive: true,
      conversationType: "order",
    }));
    const conversations = await Conversation.insertMany(convDocs);

    const msgDocs = [];
    for (const conv of conversations) {
      const [buyerId, farmerId] = conv.participants;
      msgDocs.push(
        {
          conversationId: conv._id,
          senderId: buyerId,
          senderRole: "buyer",
          content: "Hi, is the produce packed and ready for morning pickup?",
          messageType: "text",
          isRead: true,
          readAt: new Date(Date.now() - 3600_000),
          isDeleted: false,
        },
        {
          conversationId: conv._id,
          senderId: farmerId,
          senderRole: "farmer",
          content: "Confirmed, see you at the farm gate tomorrow morning!",
          messageType: "text",
          isRead: false,
          isDeleted: false,
        }
      );
    }
    await Message.insertMany(msgDocs);
  }

  // 26. Dispute (3 disputes)
  if ((await Dispute.countDocuments()) === 0) {
    await Dispute.insertMany([
      {
        disputeNumber: "DSP-DEMO-500",
        orderId: orders[2]._id,
        raisedBy: buyers[0]._id,
        raisedByRole: "buyer",
        againstUserId: orders[2].farmerId,
        disputeType: "quality_issue",
        description: "One crate had bruised produce during loading.",
        evidenceUrls: ["/images/produce-showcase.jpg"],
        status: "open",
        assignedTo: admin._id,
      },
      {
        disputeNumber: "DSP-DEMO-501",
        orderId: orders[7]._id,
        raisedBy: buyers[1]._id,
        raisedByRole: "buyer",
        againstUserId: orders[7].farmerId,
        disputeType: "quantity_mismatch",
        description: "Weight check showed 0.5 unit shortfall.",
        evidenceUrls: [],
        status: "under_review",
        assignedTo: admin._id,
        adminNotes: "Checking farm-gate weighbridge slip.",
      },
      {
        disputeNumber: "DSP-DEMO-502",
        orderId: orders[0]._id,
        raisedBy: buyers[0]._id,
        raisedByRole: "buyer",
        againstUserId: orders[0].farmerId,
        disputeType: "payment_dispute",
        description: "Duplicate UPI reference resolved.",
        evidenceUrls: [],
        status: "resolved_buyer_favor",
        assignedTo: admin._id,
        resolution: "Verified single payment and closed.",
        resolvedAt: new Date(Date.now() - 10 * DAY_MS),
      },
    ]);
  }

  // 27. FlaggedListing (3 flags)
  if ((await FlaggedListing.countDocuments()) === 0) {
    await FlaggedListing.insertMany([
      {
        listingId: listings[14]._id,
        reportedBy: buyers[0]._id,
        reason: FLAG_REASONS[0],
        details: "Please verify harvest date on this lot.",
        resolutionStatus: "open",
      },
      {
        listingId: listings[15]._id,
        reportedBy: buyers[1]._id,
        reason: FLAG_REASONS[2],
        details: "Price appears higher than regional average.",
        resolutionStatus: "open",
      },
      {
        listingId: listings[13]._id,
        reportedBy: buyers[0]._id,
        reason: FLAG_REASONS[3],
        details: "Checked and confirmed unique lot.",
        resolutionStatus: "dismissed",
        reviewedBy: admin._id,
        reviewNote: "Verified distinct harvest batch.",
      },
    ]);
  }

  // 28. SupportTicket (3 tickets)
  if ((await SupportTicket.countDocuments()) === 0) {
    await SupportTicket.insertMany([
      {
        ticketNumber: "TKT-DEMO-01",
        createdBy: buyers[0]._id,
        createdByRole: "buyer",
        assignedTo: admin._id,
        subject: "Confirming pickup slot change",
        description: "Need to shift morning slot by 30 minutes.",
        category: "order_issue",
        priority: "medium",
        status: "open",
        relatedOrderId: orders[3]._id,
        responses: [],
      },
      {
        ticketNumber: "TKT-DEMO-02",
        createdBy: farmers[0]._id,
        createdByRole: "farmer",
        assignedTo: admin._id,
        subject: "Organic certificate renewal",
        description: "Uploaded renewed TNOCD certificate.",
        category: "verification",
        priority: "high",
        status: "resolved",
        resolvedAt: new Date(Date.now() - 3 * DAY_MS),
        resolutionNotes: "Certificate verified and approved.",
        responses: [],
      },
      {
        ticketNumber: "TKT-DEMO-03",
        createdBy: buyers[1]._id,
        createdByRole: "buyer",
        subject: "UPI reference confirmation",
        description: "Checking if bank transfer receipt is verified.",
        category: "payment_issue",
        priority: "low",
        status: "in_progress",
        relatedOrderId: orders[8]._id,
        responses: [],
      },
    ]);
  }

  // 29. Notification (for all 5 users)
  if ((await Notification.countDocuments()) === 0) {
    await Notification.insertMany([
      {
        userId: farmers[0]._id,
        notificationType: "new_request",
        title: "New Purchase Request",
        message: "Demo Buyer 1 requested 10 units of your produce.",
        actionUrl: "/dashboard/farmer?tab=requests",
        priority: "high",
        isRead: false,
      },
      {
        userId: farmers[1]._id,
        notificationType: "order_update",
        title: "Order Ready for Pickup",
        message: "Order FGC-DEMO-2009 is scheduled for pickup.",
        actionUrl: "/dashboard/farmer?tab=orders",
        priority: "medium",
        isRead: false,
      },
      {
        userId: buyers[0]._id,
        notificationType: "order_update",
        title: "Order Ready at Farm Gate",
        message: "Order FGC-DEMO-2004 is ready for collection.",
        actionUrl: "/dashboard/buyer?tab=orders",
        priority: "high",
        isRead: false,
      },
      {
        userId: buyers[1]._id,
        notificationType: "order_update",
        title: "Bulk Quotation Accepted",
        message: "Your bulk Ponni Rice quotation has been confirmed.",
        actionUrl: "/dashboard/buyer?tab=bulk",
        priority: "medium",
        isRead: false,
      },
      {
        userId: admin._id,
        notificationType: "system",
        title: "System Ready",
        message: "2 Farmers, 2 Buyers, and Super Admin seeded cleanly.",
        priority: "low",
        isRead: false,
      },
    ]);
  }

  // 30. AuditLog
  if ((await AuditLog.countDocuments()) === 0) {
    await AuditLog.insertMany([
      {
        actor: admin._id,
        actorRole: "admin",
        actorEmail: admin.email,
        action: "FARMER_VERIFICATION_APPROVED",
        entityType: "FarmerProfile",
        entityId: farmers[0]._id,
        entityIdentifier: farmers[0].email,
        changes: { verificationStatus: { from: "pending", to: "approved" } },
        ipAddress: "127.0.0.1",
        severity: "info",
      },
      {
        actor: farmers[0]._id,
        actorRole: "farmer",
        actorEmail: farmers[0].email,
        action: "LISTING_CREATED",
        entityType: "ProduceListing",
        entityId: listings[0]._id,
        entityIdentifier: listings[0].title,
        ipAddress: "127.0.0.1",
        severity: "info",
      },
      {
        actor: admin._id,
        actorRole: "admin",
        actorEmail: admin.email,
        action: "SYSTEM_SETTINGS_INITIALIZED",
        entityType: "SystemSettings",
        entityIdentifier: "Initialized default platform configuration",
        severity: "info",
      },
    ]);
  }

  // 31. SystemSettings
  const defaultSettings = [
    {
      key: "platform_config",
      value: {
        platformName: "FarmGate Connect",
        defaultCurrency: "INR",
        cancellationWindowHours: 24,
        maintenanceMode: false,
        announcementBanner: "",
      },
      category: "general",
      label: "Platform Configuration",
      isPublic: true,
      lastModifiedBy: admin._id,
    },
    {
      key: "currency.default",
      value: "INR",
      category: "currency",
      label: "Default Currency",
      isPublic: true,
      lastModifiedBy: admin._id,
    },
    {
      key: "commission.platformFeePercent",
      value: 0,
      category: "commission",
      label: "Platform Fee (%)",
      isPublic: true,
      lastModifiedBy: admin._id,
    },
  ];
  for (const setting of defaultSettings) {
    await SystemSettings.findOneAndUpdate({ key: setting.key }, setting, {
      upsert: true,
      new: true,
    });
  }

  console.log("\nClean 2-Farmer / 2-Buyer / 1-Admin seed complete! Collection counts:");
  console.log({
    Users: await User.countDocuments(),
    Categories: await Category.countDocuments(),
    FarmerProfiles: await FarmerProfile.countDocuments(),
    BuyerProfiles: await BuyerProfile.countDocuments(),
    Farms: await Farm.countDocuments(),
    VerificationRequests: await VerificationRequest.countDocuments(),
    ProduceListings: await ProduceListing.countDocuments(),
    InventoryBatches: await InventoryBatch.countDocuments(),
    HarvestPlans: await HarvestPlan.countDocuments(),
    StockMovements: await StockMovement.countDocuments(),
    Expenses: await Expense.countDocuments(),
    PickupSlots: await PickupSlot.countDocuments(),
    BuyerRequests: await BuyerRequest.countDocuments(),
    Orders: await Order.countDocuments(),
    PickupBookings: await PickupBooking.countDocuments(),
    PaymentRecords: await PaymentRecord.countDocuments(),
    Reviews: await Review.countDocuments(),
    Carts: await Cart.countDocuments(),
    Wishlists: await Wishlist.countDocuments(),
    FarmerFollowers: await FarmerFollower.countDocuments(),
    BulkPurchaseRequests: await BulkPurchaseRequest.countDocuments(),
    Quotations: await Quotation.countDocuments(),
    Negotiations: await Negotiation.countDocuments(),
    Conversations: await Conversation.countDocuments(),
    Messages: await Message.countDocuments(),
    Disputes: await Dispute.countDocuments(),
    FlaggedListings: await FlaggedListing.countDocuments(),
    SupportTickets: await SupportTicket.countDocuments(),
    Notifications: await Notification.countDocuments(),
    AuditLogs: await AuditLog.countDocuments(),
    SystemSettings: await SystemSettings.countDocuments(),
  });

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
