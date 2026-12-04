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
import { Order, ORDER_STATUSES } from "../models/Order";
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
  { district: "Dindigul", town: "Oddanchatram", postalCode: "624619" },
  { district: "Thanjavur", town: "Kumbakonam", postalCode: "612001" },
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

  // 1. User (Admin, 10 Farmers, 15 Buyers)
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
  for (let i = 1; i <= 10; i++) {
    const loc = DISTRICTS[(i - 1) % DISTRICTS.length];
    const f = await User.findOneAndUpdate(
      { email: `farmer${i}@farmgate.local` },
      {
        name: `Demo Farmer ${i}`,
        email: `farmer${i}@farmgate.local`,
        passwordHash: demoHash,
        role: "farmer",
        farmName: `${loc.town} Demonstration Farm ${i}`,
        phone: `+91-90000100${String(i).padStart(2, "0")}`,
        location: { district: loc.district, town: loc.town, address: `Plot ${i}, Demo Agri Zone` },
        accountStatus: "active",
      },
      { upsert: true, new: true }
    );
    farmers.push(f);
  }

  const buyers: IUser[] = [];
  for (let i = 1; i <= 15; i++) {
    const loc = DISTRICTS[(i - 1) % DISTRICTS.length];
    const b = await User.findOneAndUpdate(
      { email: `buyer${i}@farmgate.local` },
      {
        name: `Demo Buyer ${i}`,
        email: `buyer${i}@farmgate.local`,
        passwordHash: demoHash,
        role: "buyer",
        phone: `+91-90000200${String(i).padStart(2, "0")}`,
        location: { district: loc.district, town: loc.town, address: `Market Road ${i}` },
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

  // 3. FarmerProfile (10 profiles)
  const verificationStatuses = ["approved", "approved", "approved", "pending", "not_submitted"] as const;
  for (let i = 0; i < farmers.length; i++) {
    const farmer = farmers[i];
    const method = FARMING_METHODS_LIST[i % FARMING_METHODS_LIST.length];
    const vStatus = verificationStatuses[i % verificationStatuses.length];
    await FarmerProfile.findOneAndUpdate(
      { userId: farmer._id },
      {
        userId: farmer._id,
        bio: `Experienced ${method} grower cultivating fresh seasonal produce in ${farmer.location.town}.`,
        farmingExperience: 5 + (i % 12),
        specializations: [CROPS[i % CROPS.length].title, CROPS[(i + 1) % CROPS.length].title],
        farmingMethods: method,
        totalFarmArea: 4 + (i % 8) * 1.5,
        farmAreaUnit: "acres",
        bankAccountName: farmer.name,
        upiId: `farmer${i + 1}@okicici`,
        isPublicProfile: true,
        avgRating: 4.2 + (i % 4) * 0.2,
        totalReviews: 3 + i,
        totalSales: 12 + i * 3,
        verificationStatus: vStatus,
        ...(vStatus === "approved" ? { verifiedAt: new Date(Date.now() - 15 * DAY_MS), verifiedBy: admin._id } : {}),
      },
      { upsert: true, new: true }
    );
  }

  // 4. BuyerProfile (15 profiles)
  const buyerTypes = ["individual", "household", "retailer", "restaurant", "wholesale"] as const;
  for (let i = 0; i < buyers.length; i++) {
    const buyer = buyers[i];
    const bType = buyerTypes[i % buyerTypes.length];
    const isBusiness = bType === "retailer" || bType === "restaurant" || bType === "wholesale";
    await BuyerProfile.findOneAndUpdate(
      { userId: buyer._id },
      {
        userId: buyer._id,
        buyerType: bType,
        businessName: isBusiness ? `${buyer.location.town} Fresh Mart ${i + 1}` : "",
        ...(isBusiness ? { gstNumber: `33AABCU${1000 + i}R1Z5` } : {}),
        preferredCategories: [categories[i % categories.length]._id, categories[(i + 1) % categories.length]._id],
        preferredDistricts: [DISTRICTS[i % DISTRICTS.length].district],
        totalOrders: 2 + (i % 5),
        totalSpent: 1500 + i * 450,
        avgOrderValue: 750 + i * 50,
        isVerifiedBusiness: isBusiness,
      },
      { upsert: true, new: true }
    );
  }

  // 5. Farm (10 farms, one primary per farmer)
  let farms = await Farm.find().sort({ createdAt: 1 });
  if (farms.length === 0) {
    const farmDocs = [];
    for (let i = 0; i < farmers.length; i++) {
      const loc = DISTRICTS[i % DISTRICTS.length];
      farmDocs.push({
        farmerId: farmers[i]._id,
        farmName: farmers[i].farmName || `${loc.town} Farm ${i + 1}`,
        description: `Primary agricultural plot in ${loc.town}, ${loc.district} using sustainable practices.`,
        district: loc.district,
        state: "Tamil Nadu",
        postalCode: loc.postalCode,
        fullAddress: `Survey No. ${100 + i}, ${loc.town}, ${loc.district}`,
        farmSize: 5 + (i % 6) * 2,
        farmSizeUnit: "acres",
        cropCategories: [categories[i % categories.length]._id, categories[(i + 2) % categories.length]._id],
        farmingMethods: [FARMING_METHODS_LIST[i % FARMING_METHODS_LIST.length]],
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
      });
    }
    farms = await Farm.insertMany(farmDocs);
  }

  // 6. VerificationRequest
  if ((await VerificationRequest.countDocuments()) === 0) {
    const vrStatuses = ["approved", "pending", "under_review", "info_requested", "rejected"] as const;
    const vrDocs = [];
    for (let i = 0; i < 6; i++) {
      const status = vrStatuses[i % vrStatuses.length];
      vrDocs.push({
        farmerId: farmers[i]._id,
        farmId: farms[i]._id,
        status,
        submittedDocuments: [
          { docType: "id_proof", docUrl: "/images/farmer-banner.jpg", uploadedAt: new Date(Date.now() - 10 * DAY_MS) },
          { docType: "land_record", docUrl: "/images/hero-harvest.jpg", uploadedAt: new Date(Date.now() - 10 * DAY_MS) },
        ],
        farmerNotes: `Submitting farm ownership and identity documents for ${farms[i].farmName}.`,
        adminNotes: status === "approved" ? "All documents verified." : "In verification queue.",
        ...(status === "approved" ? { reviewedBy: admin._id, reviewedAt: new Date(Date.now() - 5 * DAY_MS) } : {}),
        ...(status === "rejected" ? { rejectionReason: "Land record image was blurry. Please re-upload." } : {}),
        ...(status === "info_requested" ? { requestedInfoDetails: "Please provide latest patta/chitta copy." } : {}),
        statusHistory: [
          {
            status: "pending",
            changedBy: farmers[i]._id,
            changedByRole: "farmer",
            note: "Initial verification submission",
            changedAt: new Date(Date.now() - 10 * DAY_MS),
          },
        ],
      });
    }
    await VerificationRequest.insertMany(vrDocs);
  }

  // 7. ProduceListing (52 listings)
  let listings = await ProduceListing.find().sort({ createdAt: 1 });
  if (listings.length < 50) {
    const toCreate = [];
    for (let i = listings.length; i < 52; i++) {
      const farmer = farmers[i % farmers.length];
      const category = categories[i % categories.length];
      const crop = CROPS[i % CROPS.length];
      const loc = DISTRICTS[i % DISTRICTS.length];
      const unit: SellingUnit = SELLING_UNITS.includes(crop.unit as SellingUnit)
        ? (crop.unit as SellingUnit)
        : "kg";
      const qty = 50 + (i % 6) * 25;

      toCreate.push({
        farmerId: farmer._id,
        categoryId: category._id,
        title: `${crop.title} #${i + 1}`,
        cropVariety: crop.variety,
        description: `[Demonstration Data] Freshly harvested ${crop.title} from ${loc.town}, ${loc.district}.`,
        photos: ["/images/produce-showcase.jpg"],
        sellingUnit: unit,
        initialQuantity: qty,
        availableQuantity: qty - 5,
        askingPrice: crop.price + (i % 5) * 2,
        minimumOrderQuantity: 1,
        harvestDate: new Date(Date.now() - (i % 7) * DAY_MS),
        availabilityEndDate: new Date(Date.now() + (14 + (i % 10)) * DAY_MS),
        qualityGrade: QUALITY_GRADES[i % QUALITY_GRADES.length],
        farmingMethod: FARMING_METHODS_LIST[i % FARMING_METHODS_LIST.length],
        pickupLocation: {
          district: loc.district,
          town: loc.town,
          instructions: "Demonstration pickup at main farm gate (7 AM - 11 AM).",
        },
        status: "active",
      });
    }
    await ProduceListing.insertMany(toCreate);
    listings = await ProduceListing.find().sort({ createdAt: 1 });
  }

  // 8. InventoryBatch (15 batches)
  let batches = await InventoryBatch.find().sort({ createdAt: 1 });
  if (batches.length === 0) {
    const batchDocs = [];
    for (let i = 0; i < 15; i++) {
      const listing = listings[i];
      batchDocs.push({
        farmerId: listing.farmerId,
        listingId: listing._id,
        batchNumber: `DEMO-BTH-${1000 + i}`,
        batchSource: i % 3 === 0 ? "harvest" : i % 3 === 1 ? "purchase" : "adjustment",
        totalQuantity: listing.initialQuantity,
        availableQuantity: listing.availableQuantity,
        reservedQuantity: 5,
        soldQuantity: 10,
        damagedQuantity: i % 2,
        wastageQuantity: 1,
        sellingUnit: listing.sellingUnit,
        harvestDate: listing.harvestDate,
        expiryDate: new Date(Date.now() + 21 * DAY_MS),
        notes: "Demonstration inventory batch",
        isActive: true,
      });
    }
    batches = await InventoryBatch.insertMany(batchDocs);
  }

  // 9. HarvestPlan (8 plans)
  let harvestPlans = await HarvestPlan.find().sort({ createdAt: 1 });
  if (harvestPlans.length === 0) {
    const hpStatuses = ["planned", "in_progress", "harvested", "delayed"] as const;
    const hpDocs = [];
    for (let i = 0; i < 8; i++) {
      const farmer = farmers[i % farmers.length];
      const farm = farms[i % farms.length];
      const listing = listings[i];
      const crop = CROPS[i % CROPS.length];
      const status = hpStatuses[i % hpStatuses.length];
      hpDocs.push({
        farmerId: farmer._id,
        farmId: farm._id,
        listingId: listing._id,
        cropName: crop.title,
        cropVariety: crop.variety,
        categoryId: listing.categoryId,
        plannedHarvestDate: new Date(Date.now() + (i + 2) * DAY_MS),
        ...(status === "harvested" ? { actualHarvestDate: new Date(), actualQuantity: 135 } : {}),
        estimatedQuantity: 120 + i * 20,
        sellingUnit: crop.unit,
        status,
        ...(status === "delayed" ? { delayReason: "Unseasonal rainfall delayed picking by 2 days." } : {}),
        harvestNotes: `Scheduled harvest for ${crop.title}.`,
        weatherConditions: "Clear morning, 28C",
        fieldLocation: `Block ${i + 1}`,
        hasBeenConvertedToInventory: status === "harvested",
        ...(status === "harvested" ? { convertedBatchId: batches[i]._id } : {}),
      });
    }
    harvestPlans = await HarvestPlan.insertMany(hpDocs);
  }

  // 10. StockMovement (15 movements)
  if ((await StockMovement.countDocuments()) === 0) {
    const movementTypes = ["harvest_in", "reserved", "sold", "adjustment_in", "damaged"] as const;
    const smDocs = [];
    for (let i = 0; i < 15; i++) {
      const batch = batches[i % batches.length];
      const mType = movementTypes[i % movementTypes.length];
      smDocs.push({
        farmerId: batch.farmerId,
        listingId: batch.listingId,
        batchId: batch._id,
        movementType: mType,
        quantity: 5 + (i % 4),
        previousQuantity: 50,
        newQuantity: mType === "harvest_in" || mType === "adjustment_in" ? 55 : 45,
        reason: `Seeded ${mType} movement #${i + 1}`,
        referenceType: mType === "harvest_in" ? "harvest" : mType === "sold" ? "order" : "manual",
        performedBy: batch.farmerId,
        performedByRole: "farmer",
        notes: "Automated demo stock ledger entry",
      });
    }
    await StockMovement.insertMany(smDocs);
  }

  // 11. Expense (12 expenses)
  if ((await Expense.countDocuments()) === 0) {
    const expCategories: ExpenseCategory[] = [
      "seeds",
      "fertilizer",
      "pesticide",
      "labor",
      "irrigation",
      "transport",
      "equipment",
      "storage",
      "packaging",
    ];
    const expDocs = [];
    for (let i = 0; i < 12; i++) {
      const farmer = farmers[i % farmers.length];
      const cat = expCategories[i % expCategories.length];
      expDocs.push({
        farmerId: farmer._id,
        listingId: listings[i]._id,
        expenseCategory: cat,
        description: `Demo ${cat} expense for ${CROPS[i % CROPS.length].title}`,
        amount: 450 + i * 250,
        currency: "INR",
        expenseDate: new Date(Date.now() - (i + 1) * DAY_MS),
        relatedHarvestPlan: harvestPlans[i % harvestPlans.length]._id,
        notes: "Demonstration farm cost record",
      });
    }
    await Expense.insertMany(expDocs);
  }

  // 12. PickupSlot (12 slots)
  let pickupSlots = await PickupSlot.find().sort({ createdAt: 1 });
  if (pickupSlots.length === 0) {
    const slotDocs = [];
    for (let i = 0; i < 12; i++) {
      const farmer = farmers[i % farmers.length];
      const loc = DISTRICTS[i % DISTRICTS.length];
      slotDocs.push({
        farmerId: farmer._id,
        slotDate: new Date(Date.now() + ((i % 5) + 1) * DAY_MS),
        startTime: i % 2 === 0 ? "07:30" : "16:00",
        endTime: i % 2 === 0 ? "10:30" : "18:30",
        location: `${loc.town} Main Farm Gate`,
        district: loc.district,
        instructions: "Call farmer 15 minutes before arrival.",
        maxCapacity: 10,
        bookedCount: i < 5 ? 1 : 0,
        isActive: true,
      });
    }
    pickupSlots = await PickupSlot.insertMany(slotDocs);
  }

  // 13. BuyerRequest & 14. Order (across all ORDER_STATUSES + extra pending/rejected requests)
  let orders = await Order.find().sort({ createdAt: 1 });
  if (orders.length === 0) {
    const createdOrders = [];
    for (let i = 0; i < ORDER_STATUSES.length; i++) {
      const status = ORDER_STATUSES[i];
      const listing = listings[i];
      const buyer = buyers[i % buyers.length];
      const farmerId = listing.farmerId;

      const reqDoc = await BuyerRequest.create({
        listingId: listing._id,
        buyerId: buyer._id,
        farmerId,
        requestedQuantity: 5,
        unitPriceSnapshot: listing.askingPrice,
        quotedTotal: 5 * listing.askingPrice,
        preferredPickupWindow: "Tomorrow 8 AM - 10 AM",
        buyerNotes: "Please pack in ventilated crates.",
        status: "accepted",
      });

      const order = await Order.create({
        orderNumber: `FGC-DEMO-${2000 + i}`,
        requestId: reqDoc._id,
        listingId: listing._id,
        buyerId: buyer._id,
        farmerId,
        quantity: 5,
        sellingUnit: listing.sellingUnit,
        unitPrice: listing.askingPrice,
        totalAmount: 5 * listing.askingPrice,
        pickupDetails: {
          location: `${listing.pickupLocation.town}, ${listing.pickupLocation.district}`,
          scheduledSlot: "Tomorrow 8 AM - 10 AM",
          instructions: listing.pickupLocation.instructions,
        },
        status,
        stockRestored: status === "cancelled",
        statusHistory: [
          {
            status,
            note: `Demonstration seeded order (${status}).`,
            changedBy: farmerId,
            changedByRole: "farmer",
            changedAt: new Date(),
          },
        ],
      });
      createdOrders.push(order);
    }

    // Extra pending, rejected, and cancelled_by_buyer requests
    await BuyerRequest.insertMany([
      {
        listingId: listings[10]._id,
        buyerId: buyers[6]._id,
        farmerId: listings[10].farmerId,
        requestedQuantity: 10,
        unitPriceSnapshot: listings[10].askingPrice,
        quotedTotal: 10 * listings[10].askingPrice,
        preferredPickupWindow: "Weekend Morning",
        buyerNotes: "Looking for Grade A produce.",
        status: "pending",
      },
      {
        listingId: listings[11]._id,
        buyerId: buyers[7]._id,
        farmerId: listings[11].farmerId,
        requestedQuantity: 8,
        unitPriceSnapshot: listings[11].askingPrice,
        quotedTotal: 8 * listings[11].askingPrice,
        preferredPickupWindow: "Friday 4 PM",
        status: "rejected",
        rejectionReason: "Batch already committed to wholesale buyer.",
      },
      {
        listingId: listings[12]._id,
        buyerId: buyers[8]._id,
        farmerId: listings[12].farmerId,
        requestedQuantity: 4,
        unitPriceSnapshot: listings[12].askingPrice,
        quotedTotal: 4 * listings[12].askingPrice,
        status: "cancelled_by_buyer",
      },
    ]);

    orders = createdOrders;
  }

  // 15. PickupBooking (for each order)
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
        pickupCode: `FGC${String(100 + i)}`,
        qrCodeData: JSON.stringify({ orderNumber: order.orderNumber, code: `FGC${String(100 + i)}` }),
        status: bookingStatus,
        scheduledDate: new Date(Date.now() + DAY_MS),
        ...(bookingStatus === "collected"
          ? { collectedAt: new Date(), collectedBy: order.buyerId, isCodeUsed: true }
          : { isCodeUsed: false }),
        codeExpiresAt: new Date(Date.now() + 7 * DAY_MS),
        verificationNotes: "Demo pickup booking",
      };
    });
    await PickupBooking.insertMany(bookingDocs);
  }

  // 16. PaymentRecord (for each order)
  if ((await PaymentRecord.countDocuments()) === 0) {
    const payMethods = ["cash_on_pickup", "upi", "bank_transfer"] as const;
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
        referenceNumber: `REF-DEMO-${3000 + i}`,
        transactionId: pStatus === "verified" || pStatus === "submitted" ? `TXN${900000 + i}` : undefined,
        submittedAt: pStatus !== "pending" ? new Date(Date.now() - DAY_MS) : undefined,
        verifiedAt: pStatus === "verified" ? new Date() : undefined,
        verifiedBy: pStatus === "verified" ? order.farmerId : undefined,
        refundAmount: pStatus === "refunded" ? order.totalAmount : 0,
        refundedAt: pStatus === "refunded" ? new Date() : undefined,
        refundReason: pStatus === "refunded" ? "Order cancelled before pickup" : undefined,
        notes: "Demonstration payment record",
      };
    });
    await PaymentRecord.insertMany(payDocs);
  }

  // 17. Review (for collected/completed orders)
  if ((await Review.countDocuments()) === 0) {
    const reviewableOrders = orders.filter(
      (o) => o.status === "collected" || o.status === "completed"
    );
    const reviewDocs = reviewableOrders.map((order) => ({
      orderId: order._id,
      listingId: order.listingId,
      farmerId: order.farmerId,
      buyerId: order.buyerId,
      overallRating: 5,
      qualityRating: 5,
      freshnessRating: 5,
      farmerServiceRating: 5,
      title: "Fresh farm-gate harvest",
      comment: "Demonstration review: Fresh produce and smooth farm-gate pickup.",
      isVerifiedPurchase: true,
      helpfulCount: 3,
    }));
    if (reviewDocs.length > 0) {
      await Review.insertMany(reviewDocs);
    }
  }

  // 18. Cart (5 buyers)
  for (let i = 0; i < 5; i++) {
    const buyer = buyers[i];
    const l1 = listings[i * 2];
    const l2 = listings[i * 2 + 1];
    await Cart.findOneAndUpdate(
      { buyerId: buyer._id },
      {
        buyerId: buyer._id,
        items: [
          {
            listingId: l1._id,
            farmerId: l1.farmerId,
            quantity: 3,
            sellingUnit: l1.sellingUnit,
            priceAtAdd: l1.askingPrice,
            addedAt: new Date(),
          },
          {
            listingId: l2._id,
            farmerId: l2.farmerId,
            quantity: 2,
            sellingUnit: l2.sellingUnit,
            priceAtAdd: l2.askingPrice,
            addedAt: new Date(),
          },
        ],
        totalItems: 5,
        lastUpdated: new Date(),
      },
      { upsert: true, new: true }
    );
  }

  // 19. Wishlist (5 buyers)
  for (let i = 0; i < 5; i++) {
    const buyer = buyers[i];
    await Wishlist.findOneAndUpdate(
      { buyerId: buyer._id },
      {
        buyerId: buyer._id,
        items: [
          {
            listingId: listings[i + 15]._id,
            addedAt: new Date(),
            notifyOnRestock: true,
            notifyOnPriceChange: true,
          },
          {
            listingId: listings[i + 20]._id,
            addedAt: new Date(),
            notifyOnRestock: false,
            notifyOnPriceChange: true,
          },
        ],
      },
      { upsert: true, new: true }
    );
  }

  // 20. FarmerFollower (10 unique buyer-farmer pairs)
  for (let i = 0; i < 10; i++) {
    await FarmerFollower.findOneAndUpdate(
      { buyerId: buyers[i]._id, farmerId: farmers[i]._id },
      {
        buyerId: buyers[i]._id,
        farmerId: farmers[i]._id,
        notifyOnNewListing: true,
        notifyOnRestock: i % 2 === 0,
        followedAt: new Date(Date.now() - i * DAY_MS),
      },
      { upsert: true, new: true }
    );
  }

  // 21. BulkPurchaseRequest, 22. Quotation, 23. Negotiation
  let bulkRequests = await BulkPurchaseRequest.find().sort({ createdAt: 1 });
  if (bulkRequests.length === 0) {
    const brStatuses = ["open", "receiving_quotes", "negotiating", "completed", "open", "receiving_quotes"] as const;
    const brDocs = [];
    for (let i = 0; i < 6; i++) {
      const crop = CROPS[i];
      const loc = DISTRICTS[i % DISTRICTS.length];
      brDocs.push({
        buyerId: buyers[i]._id,
        categoryId: categories[i % categories.length]._id,
        productDescription: `Bulk requirement for ${crop.title} (${crop.variety}) for retail supply.`,
        requiredQuantity: 200 + i * 50,
        requiredUnit: crop.unit,
        requiredByDate: new Date(Date.now() + (10 + i) * DAY_MS),
        targetPricePerUnit: Math.max(1, crop.price - 5),
        location: loc.town,
        district: loc.district,
        additionalRequirements: "Uniform grade A sorting preferred.",
        status: brStatuses[i],
        receivedQuotations: 1,
        expiresAt: new Date(Date.now() + 20 * DAY_MS),
      });
    }
    await BulkPurchaseRequest.insertMany(brDocs);
    bulkRequests = await BulkPurchaseRequest.find().sort({ createdAt: 1 });

    const quoteStatuses = ["sent", "viewed", "countered", "accepted", "sent", "viewed"] as const;
    const quoteDocs = bulkRequests.map((br, i) => ({
      bulkRequestId: br._id,
      farmerId: farmers[i]._id,
      buyerId: br.buyerId,
      listingId: listings[i]._id,
      quotedQuantity: br.requiredQuantity,
      quotedUnit: br.requiredUnit,
      unitPrice: CROPS[i].price,
      totalPrice: br.requiredQuantity * CROPS[i].price,
      validUntil: new Date(Date.now() + 7 * DAY_MS),
      deliveryTerms: "Farm-gate pickup with crate loading assistance.",
      additionalNotes: "Freshly harvested lot ready on schedule.",
      status: quoteStatuses[i],
      viewedAt: quoteStatuses[i] !== "sent" ? new Date() : undefined,
      respondedAt: quoteStatuses[i] === "accepted" || quoteStatuses[i] === "countered" ? new Date() : undefined,
    }));
    const quotations = await Quotation.insertMany(quoteDocs);

    // Link selectedQuotationId on completed bulk request
    await BulkPurchaseRequest.updateOne(
      { _id: bulkRequests[3]._id },
      { $set: { selectedQuotationId: quotations[3]._id } }
    );

    const negDocs = [];
    for (let i = 0; i < 4; i++) {
      const q = quotations[i];
      const isCompleted = i === 3;
      negDocs.push({
        quotationId: q._id,
        bulkRequestId: q.bulkRequestId,
        farmerId: q.farmerId,
        buyerId: q.buyerId,
        rounds: [
          {
            roundNumber: 1,
            initiatedBy: q.farmerId,
            initiatedByRole: "farmer",
            action: "quotation",
            offeredQuantity: q.quotedQuantity,
            offeredUnit: q.quotedUnit,
            offeredUnitPrice: q.unitPrice,
            offeredTotal: q.totalPrice,
            message: "Initial quotation for bulk lot.",
            createdAt: new Date(Date.now() - 2 * DAY_MS),
          },
          {
            roundNumber: 2,
            initiatedBy: q.buyerId,
            initiatedByRole: "buyer",
            action: isCompleted ? "accepted" : "counteroffer",
            offeredQuantity: q.quotedQuantity,
            offeredUnit: q.quotedUnit,
            offeredUnitPrice: Math.max(1, q.unitPrice - 3),
            offeredTotal: q.quotedQuantity * Math.max(1, q.unitPrice - 3),
            message: isCompleted ? "Accepted terms and pricing." : "Can we do 3 INR lower per unit?",
            createdAt: new Date(Date.now() - DAY_MS),
          },
        ],
        currentStatus: isCompleted ? "completed" : "active",
        ...(isCompleted
          ? {
              finalPrice: q.totalPrice,
              finalQuantity: q.quotedQuantity,
              completedAt: new Date(),
            }
          : {}),
      });
    }
    await Negotiation.insertMany(negDocs);
  }

  // 24. Conversation & 25. Message
  if ((await Conversation.countDocuments()) === 0) {
    const convDocs = orders.slice(0, 5).map((order, i) => ({
      participants: [order.buyerId, order.farmerId],
      orderId: order._id,
      lastMessage: "Thank you, see you at the farm gate!",
      lastMessageAt: new Date(),
      lastMessageBy: order.buyerId,
      unreadCounts: [
        { userId: order.buyerId, count: 0 },
        { userId: order.farmerId, count: i % 2 },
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
          content: "Hello! Is the harvest ready for tomorrow morning pickup?",
          messageType: "text",
          isRead: true,
          readAt: new Date(Date.now() - 3600_000),
          isDeleted: false,
        },
        {
          conversationId: conv._id,
          senderId: farmerId,
          senderRole: "farmer",
          content: "Yes, freshly picked and packed. Gate opens at 7 AM.",
          messageType: "text",
          isRead: true,
          readAt: new Date(Date.now() - 1800_000),
          isDeleted: false,
        },
        {
          conversationId: conv._id,
          senderId: buyerId,
          senderRole: "buyer",
          content: "Thank you, see you at the farm gate!",
          messageType: "text",
          isRead: false,
          isDeleted: false,
        }
      );
    }
    await Message.insertMany(msgDocs);
  }

  // 26. Dispute
  if ((await Dispute.countDocuments()) === 0) {
    const disputeStatuses = ["open", "under_review", "resolved_buyer_favor", "closed"] as const;
    const disputeTypes = ["quality_issue", "quantity_mismatch", "payment_dispute", "other"] as const;
    const disputeDocs = orders.slice(0, 4).map((order, i) => {
      const status = disputeStatuses[i];
      return {
        disputeNumber: `DSP-DEMO-${500 + i}`,
        orderId: order._id,
        raisedBy: order.buyerId,
        raisedByRole: "buyer",
        againstUserId: order.farmerId,
        disputeType: disputeTypes[i],
        description: `Demonstration dispute regarding ${disputeTypes[i].replace("_", " ")} for order ${order.orderNumber}.`,
        evidenceUrls: ["/images/produce-showcase.jpg"],
        status,
        assignedTo: admin._id,
        adminNotes: "Reviewed by moderation team.",
        ...(status.startsWith("resolved") || status === "closed"
          ? { resolution: "Partial adjustment agreed between parties.", resolvedAt: new Date() }
          : {}),
      };
    });
    await Dispute.insertMany(disputeDocs);
  }

  // 27. FlaggedListing
  if ((await FlaggedListing.countDocuments()) === 0) {
    const resStatuses = ["open", "dismissed", "listing_hidden", "open"] as const;
    const flagDocs = [0, 1, 2, 3].map((i) => ({
      listingId: listings[20 + i]._id,
      reportedBy: buyers[i]._id,
      reason: FLAG_REASONS[i % FLAG_REASONS.length],
      details: "Demonstration flagged listing report for admin moderation queue.",
      resolutionStatus: resStatuses[i],
      ...(resStatuses[i] !== "open"
        ? { reviewedBy: admin._id, reviewNote: "Reviewed by admin." }
        : {}),
    }));
    await FlaggedListing.insertMany(flagDocs);
  }

  // 28. SupportTicket
  if ((await SupportTicket.countDocuments()) === 0) {
    const ticketDocs = [
      {
        ticketNumber: "TKT-DEMO-01",
        createdBy: buyers[0]._id,
        createdByRole: "buyer",
        assignedTo: admin._id,
        subject: "Demonstration Support Enquiry",
        description: "Checking pickup slot timings for demonstration order.",
        category: "order_issue",
        priority: "medium",
        status: "open",
        relatedOrderId: orders[0]?._id,
        responses: [
          {
            responderId: admin._id,
            responderRole: "admin",
            message: "We have notified the farmer to confirm your morning slot.",
            isInternal: false,
            createdAt: new Date(),
          },
        ],
      },
      {
        ticketNumber: "TKT-DEMO-02",
        createdBy: farmers[0]._id,
        createdByRole: "farmer",
        assignedTo: admin._id,
        subject: "Farm Verification Document Query",
        description: "Confirming whether organic certificate PDF is accepted.",
        category: "verification",
        priority: "high",
        status: "resolved",
        resolvedAt: new Date(),
        resolutionNotes: "Confirmed PDF and JPEG formats are supported.",
        responses: [],
      },
      {
        ticketNumber: "TKT-DEMO-03",
        createdBy: buyers[1]._id,
        createdByRole: "buyer",
        subject: "UPI Payment Reference Update",
        description: "Unable to edit UPI transaction reference after submission.",
        category: "payment_issue",
        priority: "low",
        status: "in_progress",
        relatedOrderId: orders[1]?._id,
        responses: [],
      },
    ];
    await SupportTicket.insertMany(ticketDocs);
  }

  // 29. Notification
  if ((await Notification.countDocuments()) === 0) {
    await Notification.insertMany([
      {
        userId: farmers[0]._id,
        notificationType: "order_update",
        title: "Welcome to FarmGate Connect",
        message: "Demonstration notifications are active for your Farmer Hub.",
        priority: "medium",
        isRead: false,
      },
      {
        userId: farmers[0]._id,
        notificationType: "new_request",
        title: "New Purchase Request Received",
        message: "A buyer requested 5 units from your produce listing.",
        referenceType: "Order",
        referenceId: orders[0]?._id,
        actionUrl: "/dashboard/farmer",
        priority: "high",
        isRead: false,
      },
      {
        userId: buyers[0]._id,
        notificationType: "order_update",
        title: "Order Confirmed",
        message: `Your order ${orders[0]?.orderNumber ?? "FGC-DEMO-2000"} has been confirmed.`,
        referenceType: "Order",
        referenceId: orders[0]?._id,
        actionUrl: "/dashboard/buyer",
        priority: "medium",
        isRead: true,
        readAt: new Date(),
      },
      {
        userId: admin._id,
        notificationType: "system",
        title: "System Seed Completed",
        message: "All demonstration collections have been initialized.",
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
        severity: "info",
      },
    ]);
  }

  // 31. SystemSettings
  const defaultSettings = [
    {
      key: "platform.name",
      value: "FarmGate Connect",
      category: "general",
      label: "Platform Name",
      description: "Public display name of the marketplace",
      isPublic: true,
      lastModifiedBy: admin._id,
    },
    {
      key: "currency.default",
      value: "INR",
      category: "currency",
      label: "Default Currency",
      description: "Primary transaction currency",
      isPublic: true,
      lastModifiedBy: admin._id,
    },
    {
      key: "listing.maxPhotos",
      value: 5,
      category: "listing",
      label: "Max Listing Photos",
      description: "Maximum photos allowed per produce listing",
      isPublic: true,
      lastModifiedBy: admin._id,
    },
    {
      key: "order.pickupCodeExpiryDays",
      value: 7,
      category: "order",
      label: "Pickup Code Expiry (Days)",
      description: "Days before an unused pickup code expires",
      isPublic: false,
      lastModifiedBy: admin._id,
    },
    {
      key: "commission.platformFeePercent",
      value: 0,
      category: "commission",
      label: "Platform Fee (%)",
      description: "Zero-middleman direct farm-gate fee percentage",
      isPublic: true,
      lastModifiedBy: admin._id,
    },
    {
      key: "maintenance.enabled",
      value: false,
      category: "maintenance",
      label: "Maintenance Mode",
      description: "Toggle site-wide maintenance banner",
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

  console.log("\nFull database seed complete! Collection counts:");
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
