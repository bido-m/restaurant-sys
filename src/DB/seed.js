import { randomUUID } from "crypto";
import "dotenv/config";
import bcrypt from "bcrypt";
import { sequelize, DBconn } from "./connection.js";
import { setupRelation } from "./run.js";
import { branchModel } from "./Models/branch.model.js";
import { userModel } from "./Models/user.model.js";
import { kitchenStationModel } from "./Models/kitchenStation.model.js";
import { categoryModel } from "./Models/category.model.js";
import { sizeModel } from "./Models/size.model.js";
import { additionModel } from "./Models/addition.model.js";
import { productModel } from "./Models/product.model.js";
import { productSizeModel } from "./Models/productSize.model.js";
import { productAdditionModel } from "./Models/productAddition.model.js";
import { deliveryZoneModel } from "./Models/deliveryZone.model.js";
import { discountModel } from "./Models/discount.model.js";
import { customerModel } from "./Models/customer.model.js";
import { cashierShiftModel } from "./Models/cashierShift.model.js";
import { cashMovementModel } from "./Models/cashMovement.model.js";
import { orderModel } from "./Models/order.model.js";
import { orderDetailsModel } from "./Models/orderDetails.model.js";
import { orderDetailAdditionModel } from "./Models/orderDetailAddition.model.js";
import { orderPaymentModel } from "./Models/orderPayment.model.js";
import { refundModel } from "./Models/refund.model.js";
import { complaintModel } from "./Models/complaint.model.js";

const daysAgo = (days, hour = 14) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, Math.floor(Math.random() * 55), 0, 0);
  return d;
};

const runSeed = async () => {
  setupRelation();
  await DBconn();

  const tableNames = Object.values(sequelize.models)
    .map((m) => `"${m.getTableName()}"`)
    .join(", ");
  if (tableNames) {
    await sequelize.query(`TRUNCATE TABLE ${tableNames} RESTART IDENTITY CASCADE;`);
  }

  const branches = await branchModel.bulkCreate([
    { name: "فرع المعادي", address: "شارع 9 - المعادي", phone: "01001112233", is_accepting_orders: true },
    { name: "فرع مدينة نصر", address: "شارع عباس العقاد - مدينة نصر", phone: "01004445566", is_accepting_orders: true },
    { name: "فرع المهندسين", address: "شارع جامعة الدول العربية - المهندسين", phone: "01007778899", is_accepting_orders: true },
  ]);

  const hashedPassword = await bcrypt.hash("123456", 10);
  const users = await userModel.bulkCreate([
    { first_name: "أحمد", last_name: "المالك", email: "owner@shawarma.com", password: hashedPassword, phone: "01010000001", role: "owner", branch_id: branches[0].id },
    { first_name: "محمد", last_name: "مدير المعادي", email: "manager1@shawarma.com", password: hashedPassword, phone: "01010000002", role: "branch_manager", branch_id: branches[0].id },
    { first_name: "خالد", last_name: "مدير مدينة نصر", email: "manager2@shawarma.com", password: hashedPassword, phone: "01010000003", role: "branch_manager", branch_id: branches[1].id },
    { first_name: "سارة", last_name: "كاشير 1", email: "cashier1@shawarma.com", password: hashedPassword, phone: "01010000004", role: "cashier", branch_id: branches[0].id },
    { first_name: "يوسف", last_name: "كاشير 2", email: "cashier2@shawarma.com", password: hashedPassword, phone: "01010000005", role: "cashier", branch_id: branches[1].id },
    { first_name: "عمر", last_name: "كاشير 3", email: "cashier3@shawarma.com", password: hashedPassword, phone: "01010000006", role: "cashier", branch_id: branches[2].id },
    { first_name: "محمود", last_name: "شيف شاورما", email: "kitchen1@shawarma.com", password: hashedPassword, phone: "01010000007", role: "kitchen", branch_id: branches[0].id },
    { first_name: "حسن", last_name: "شيف مشويات", email: "kitchen2@shawarma.com", password: hashedPassword, phone: "01010000008", role: "kitchen", branch_id: branches[1].id },
  ]);

  const stations = [];
  for (const branch of branches) {
    const created = await kitchenStationModel.bulkCreate([
      { branch_id: branch.id, name: "شاورما وفتة", code: "SHAWARMA", sort_order: 1, is_active: true },
      { branch_id: branch.id, name: "مشويات ووجبات", code: "GRILL", sort_order: 2, is_active: true },
    ]);
    stations.push(...created);
  }

  const categoryDefs = [
    { name: "شاورما سوري", stationIdx: 0 },
    { name: "فتة شاورما", stationIdx: 0 },
    { name: "مشويات على الفحم", stationIdx: 1 },
    { name: "مقبلات وبطاطس", stationIdx: 0 },
    { name: "مشروبات", stationIdx: 1 },
  ];

  const categories = [];
  for (let b = 0; b < branches.length; b++) {
    for (const def of categoryDefs) {
      const cat = await categoryModel.create({
        name: def.name,
        branch_id: branches[b].id,
        kitchen_station_id: stations[b * 2 + def.stationIdx].id,
      });
      categories.push(cat);
    }
  }

  const sizes = await sizeModel.bulkCreate([
    { size_name: "صغير" },
    { size_name: "وسط" },
    { size_name: "كبير" },
    { size_name: "دبل" },
    { size_name: "عائلي" },
  ]);

  const additions = await additionModel.bulkCreate([
    { name: "ثومية زيادة", is_available: true },
    { name: "جبنة شيدر سايحة", is_available: true },
    { name: "هالبينو", is_available: true },
    { name: "مخلل خيار", is_available: true },
    { name: "بطاطس محمرة", is_available: true },
    { name: "عيش مقرمش", is_available: true },
  ]);

  const menuCatalog = [
    { name: "شاورما فراخ سوري", desc: "شاورما فراخ متبلة على الفحم مع ثومية ومخلل", catOffset: 0, prices: [75, 95, 115, 145] },
    { name: "شاورما لحمة سوري", desc: "شاورما لحمة بلدي مع طحينة وبصل وسماق", catOffset: 0, prices: [85, 110, 135, 165] },
    { name: "ماريا شاورما فراخ", desc: "عيش تورتيلا محمص محشي شاورما وموتزاريلا", catOffset: 0, prices: [110, 140, 170] },
    { name: "فتة شاورما فراخ", desc: "أرز بسمتي مع عيش محمص وثومية وشاورما فراخ", catOffset: 1, prices: [120, 155, 195, 290] },
    { name: "فتة شاورما لحمة", desc: "أرز بسمتي مع عيش محمص وطحينة وشاورما لحمة", catOffset: 1, prices: [140, 180, 225, 330] },
    { name: "فتة شاورما ميكس", desc: "ميكس فراخ ولحمة مع أرز بسمتي وعيش مقرمش", catOffset: 1, prices: [150, 195, 240, 350] },
    { name: "وجبة شيش طاووق", desc: "قطع شيش طاووق مشوية مع أرز وثومية وسلطة", catOffset: 2, prices: [150, 195, 260] },
    { name: "وجبة كباب وكفتة", desc: "كباب وكفتة مشوية على الفحم مع طحينة وسلطات", catOffset: 2, prices: [210, 280, 390] },
    { name: "علبة بطاطس بالثومية", desc: "بطاطس مقرمشة مع صوص ثومية", catOffset: 3, prices: [35, 50, 70] },
    { name: "بوكس كول سلو وثومية", desc: "سلطة كول سلو طازجة مع ثومية", catOffset: 3, prices: [25, 40] },
    { name: "بيبسي كانز", desc: "مشروب غازي بارد", catOffset: 4, prices: [25] },
    { name: "عصير مانجو فريش", desc: "عصير مانجو طبيعي", catOffset: 4, prices: [45, 65] },
  ];

  const productsToInsert = [];
  const productSizesToInsert = [];
  const productAdditionsToInsert = [];
  const products = [];
  const productSizes = [];

  for (let b = 0; b < branches.length; b++) {
    for (const item of menuCatalog) {
      const cat = categories[b * categoryDefs.length + item.catOffset];
      const productId = randomUUID();
      const product = {
        id: productId,
        product_name: item.name,
        description: item.desc,
        category_id: cat.id,
        is_available: true,
      };
      productsToInsert.push(product);
      products.push({ product, branchIdx: b, stationId: cat.kitchen_station_id });

      for (let s = 0; s < item.prices.length; s++) {
        const ps = {
          id: randomUUID(),
          product_id: productId,
          size_id: sizes[s].id,
          price: item.prices[s],
        };
        productSizesToInsert.push(ps);
        productSizes.push({ ps, product, size: sizes[s], branchIdx: b, stationId: cat.kitchen_station_id });
      }

      if (item.catOffset <= 2) {
        for (let a = 0; a < 4; a++) {
          productAdditionsToInsert.push({
            id: randomUUID(),
            product_id: productId,
            addition_id: additions[a].id,
            price: (a + 1) * 10,
          });
        }
      }
    }
  }

  await productModel.bulkCreate(productsToInsert);
  await productSizeModel.bulkCreate(productSizesToInsert);
  await productAdditionModel.bulkCreate(productAdditionsToInsert);

  const zones = [];
  const zoneNames = ["دجلة", "زهراء المعادي", "الحي السابع", "عباس العقاد", "ميدان لبنان", "المهندسين"];
  for (let i = 0; i < branches.length; i++) {
    for (let z = 0; z < 2; z++) {
      const zone = await deliveryZoneModel.create({
        name: zoneNames[i * 2 + z],
        price: 20 + z * 10,
        branch_id: branches[i].id,
        is_available: true,
      });
      zones.push(zone);
    }
  }

  await discountModel.bulkCreate([
    {
      name: "خصم 15% على فتة الشاورما",
      type: "percentage",
      value: 15,
      category_id: categories[1].id,
      is_active: true,
      starts_at: daysAgo(10, 0),
      ends_at: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    },
    {
      name: "خصم 20 جنيه على المشويات",
      type: "fixed",
      value: 20,
      category_id: categories[2].id,
      is_active: true,
      starts_at: daysAgo(7, 0),
      ends_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    },
  ]);

  const customerNames = [
    "كريم عادل", "منى طارق", "مصطفى إبراهيم", "هدى سامي", "عمر فاروق",
    "ياسمين نبيل", "رامي حسين", "نورهان جمال", "تامر شريف", "دينا مجدي",
    "إسلام فتحي", "سلمى هشام", "زياد محمود", "رنا أيمن", "بلال عصام",
    "مروان وليد", "آية خالد", "حازم مصطفى", "شروق عماد", "أنس صلاح",
    "فادي جورج", "بسنت أشرف", "معتز يحيى", "هاجر علاء", "شادي محسن",
    "لوجين كريم", "أدهم سمير", "ميادة جمال", "مازن تامر", "ندى حسام",
  ];

  const customers = await customerModel.bulkCreate(
    customerNames.map((full_name, i) => ({
      full_name,
      phone: `010250000${String(i + 1).padStart(2, "0")}`,
      is_vip: i < 6,
    })),
  );

  const shifts = [];
  const cashiers = users.filter((u) => u.role === "cashier");
  for (let d = 13; d >= 1; d--) {
    const cashier = cashiers[d % cashiers.length];
    const opening = 500;
    const cashSales = 2200 + (d % 4) * 450;
    const cardSales = 1100 + (d % 3) * 300;
    const walletSales = 400 + (d % 2) * 150;
    const instapaySales = 600 + (d % 3) * 200;
    const expenses = 120 + (d % 3) * 50;
    const withdrawals = d % 2 === 0 ? 500 : 0;
    const cashRefunds = d % 5 === 0 ? 120 : 0;
    const expected = opening + cashSales - cashRefunds - expenses - withdrawals;
    const actual = expected + (d % 3 === 0 ? -10 : 0);

    const shift = await cashierShiftModel.create({
      branch_id: cashier.branch_id,
      user_id: cashier.id,
      status: "closed",
      opened_at: daysAgo(d, 10),
      closed_at: daysAgo(d, 23),
      opening_cash: opening,
      expected_cash: expected,
      actual_cash: actual,
      cash_difference: actual - expected,
      total_cash_sales: cashSales,
      total_card_sales: cardSales,
      total_wallet_sales: walletSales,
      total_instapay_sales: instapaySales,
      total_cash_refunds: cashRefunds,
      total_expenses: expenses,
      total_withdrawals: withdrawals,
      total_deposits: 0,
      close_note: "إغلاق الوردية اليومية",
    });
    shifts.push(shift);

    await cashMovementModel.create({
      shift_id: shift.id,
      branch_id: cashier.branch_id,
      created_by: cashier.id,
      type: "expense",
      amount: expenses,
      reason: "شراء خضار ومناديل ومستلزمات مطبخ",
      createdAt: daysAgo(d, 15),
    });
  }

  const openShift = await cashierShiftModel.create({
    branch_id: branches[0].id,
    user_id: cashiers[0].id,
    status: "open",
    opened_at: daysAgo(0, 10),
    opening_cash: 500,
  });
  shifts.push(openShift);

  const sources = ["web", "whatsapp", "messenger", "instagram", "in_branch"];
  const methods = ["cash", "card", "wallet", "instapay"];
  const manager = users.find((u) => u.role === "owner");

  const customerOrderPlan = [];
  for (let c = 0; c < 6; c++) {
    for (let k = 0; k < 7; k++) {
      customerOrderPlan.push({ customerIdx: c, day: (c + k * 2) % 14 });
    }
  }
  for (let c = 6; c < customers.length; c++) {
    const count = 2 + (c % 3);
    for (let k = 0; k < count; k++) {
      customerOrderPlan.push({ customerIdx: c, day: (c + k * 3) % 14 });
    }
  }

  const ordersToInsert = [];
  const detailsToInsert = [];
  const detailAdditionsToInsert = [];
  const paymentsToInsert = [];
  const refundsToInsert = [];

  let orderCounter = 1001;
  for (let idx = 0; idx < customerOrderPlan.length; idx++) {
    const { customerIdx, day } = customerOrderPlan[idx];
    const customer = customers[customerIdx];
    const branchIdx = idx % branches.length;
    const branch = branches[branchIdx];
    const isDelivery = idx % 3 !== 2;
    const zone = isDelivery ? zones[branchIdx * 2 + (idx % 2)] : null;
    const orderCreatedAt = daysAgo(day, 12 + (idx % 11));
    const shift = day === 0 ? openShift : shifts[Math.min(13 - day, shifts.length - 2)];

    let orderStatus = "completed";
    let paymentStatus = "paid";
    let itemStatus = "ready";

    if (day === 0) {
      const todayMod = idx % 4;
      if (todayMod === 0) {
        orderStatus = "received";
        paymentStatus = "unpaid";
        itemStatus = "pending";
      } else if (todayMod === 1) {
        orderStatus = "in preparation";
        paymentStatus = "partial";
        itemStatus = "preparing";
      } else if (todayMod === 2) {
        orderStatus = "ready";
        paymentStatus = "paid";
        itemStatus = "ready";
      } else {
        orderStatus = "delivered";
        paymentStatus = "paid";
        itemStatus = "ready";
      }
    } else if (idx % 19 === 0) {
      orderStatus = "cancelled";
      paymentStatus = "refunded";
      itemStatus = "pending";
    } else if (isDelivery && idx % 5 !== 0) {
      orderStatus = "delivered";
    }

    const branchProductSizes = productSizes.filter((p) => p.branchIdx === branchIdx);
    const chosen1 = branchProductSizes[idx % branchProductSizes.length];
    const chosen2 = branchProductSizes[(idx + 5) % branchProductSizes.length];
    const qty1 = 1 + (idx % 2);
    const qty2 = 1;
    const price1 = Number(chosen1.ps.price);
    const price2 = Number(chosen2.ps.price);
    const additionPrice = idx % 2 === 0 ? 10 : 0;
    const subtotal = price1 * qty1 + price2 * qty2 + additionPrice;
    const discountAmount = idx % 4 === 0 ? Math.round(subtotal * 0.1) : 0;
    const deliveryFee = isDelivery ? Number(zone.price) : 0;
    const totalAmount = subtotal - discountAmount + deliveryFee;

    const orderId = randomUUID();
    const detail1Id = randomUUID();
    const trackingCode = `ORD-${orderCounter++}`;

    ordersToInsert.push({
      id: orderId,
      tracking_code: trackingCode,
      customer_id: customer.id,
      branch_id: branch.id,
      shift_id: shift.id,
      order_type: isDelivery ? "delivery" : "pickup",
      source: sources[idx % sources.length],
      full_name: customer.full_name,
      phone: customer.phone,
      address_details: isDelivery ? `شارع ${10 + (idx % 20)} - ${zone.name}` : null,
      delivery_zone_id: isDelivery ? zone.id : null,
      order_status: orderStatus,
      payment_status: paymentStatus,
      subtotal,
      discount_amount: discountAmount,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      cancelled_by: orderStatus === "cancelled" ? manager.id : null,
      cancel_reason: orderStatus === "cancelled" ? "طلب العميل الإلغاء" : null,
      cancelled_at: orderStatus === "cancelled" ? orderCreatedAt : null,
      createdAt: orderCreatedAt,
      updatedAt: orderCreatedAt,
    });

    detailsToInsert.push(
      {
        id: detail1Id,
        order_id: orderId,
        product_id: chosen1.product.id,
        product_size_id: chosen1.ps.id,
        kitchen_station_id: chosen1.stationId,
        product_name: chosen1.product.product_name,
        size_name: chosen1.size.size_name,
        product_price: price1,
        quantity: qty1,
        total_price: price1 * qty1 + additionPrice,
        has_discount: discountAmount > 0,
        item_status: itemStatus,
        createdAt: orderCreatedAt,
        updatedAt: orderCreatedAt,
      },
      {
        id: randomUUID(),
        order_id: orderId,
        product_id: chosen2.product.id,
        product_size_id: chosen2.ps.id,
        kitchen_station_id: chosen2.stationId,
        product_name: chosen2.product.product_name,
        size_name: chosen2.size.size_name,
        product_price: price2,
        quantity: qty2,
        total_price: price2 * qty2,
        has_discount: false,
        item_status: itemStatus,
        createdAt: orderCreatedAt,
        updatedAt: orderCreatedAt,
      },
    );

    if (additionPrice > 0) {
      detailAdditionsToInsert.push({
        id: randomUUID(),
        order_detail_id: detail1Id,
        addition_id: additions[0].id,
        addition_name: additions[0].name,
        price: 10,
        quantity: 1,
        createdAt: orderCreatedAt,
      });
    }

    if (paymentStatus === "paid") {
      if (idx % 6 === 0) {
        const cashPart = Math.floor(totalAmount / 2);
        paymentsToInsert.push(
          { id: randomUUID(), order_id: orderId, shift_id: shift.id, created_by: cashiers[0].id, method: "cash", amount: cashPart, status: "paid", createdAt: orderCreatedAt },
          { id: randomUUID(), order_id: orderId, shift_id: shift.id, created_by: cashiers[0].id, method: "card", amount: totalAmount - cashPart, reference_number: `VISA-${orderCounter}`, status: "paid", createdAt: orderCreatedAt },
        );
      } else {
        paymentsToInsert.push({
          id: randomUUID(),
          order_id: orderId,
          shift_id: shift.id,
          created_by: cashiers[0].id,
          method: methods[idx % methods.length],
          amount: totalAmount,
          status: "paid",
          createdAt: orderCreatedAt,
        });
      }
    } else if (paymentStatus === "partial") {
      paymentsToInsert.push({
        id: randomUUID(),
        order_id: orderId,
        shift_id: shift.id,
        created_by: cashiers[0].id,
        method: "cash",
        amount: Math.floor(totalAmount / 2),
        status: "paid",
        createdAt: orderCreatedAt,
      });
    } else if (paymentStatus === "refunded") {
      paymentsToInsert.push({
        id: randomUUID(),
        order_id: orderId,
        shift_id: shift.id,
        created_by: cashiers[0].id,
        method: "cash",
        amount: totalAmount,
        status: "refunded",
        createdAt: orderCreatedAt,
      });
      refundsToInsert.push({
        id: randomUUID(),
        order_id: orderId,
        shift_id: shift.id,
        approved_by: manager.id,
        refund_type: "full",
        amount: totalAmount,
        method: "cash",
        reason: "إلغاء الطلب واسترداد المبلغ",
        createdAt: orderCreatedAt,
      });
    }
  }

  await orderModel.bulkCreate(ordersToInsert);
  await orderDetailsModel.bulkCreate(detailsToInsert);
  if (detailAdditionsToInsert.length) await orderDetailAdditionModel.bulkCreate(detailAdditionsToInsert);
  if (paymentsToInsert.length) await orderPaymentModel.bulkCreate(paymentsToInsert);
  if (refundsToInsert.length) await refundModel.bulkCreate(refundsToInsert);

  const complaintStatuses = ["open", "in_review", "resolved", "closed"];
  const complaintSources = ["web", "whatsapp", "messenger", "instagram"];
  const complaintPriorities = ["low", "medium", "high"];
  const complaintTexts = [
    "تأخير في توصيل طلب الشاورما عن الميعاد",
    "الثومية كانت ناقصة في الطلب",
    "البطاطس وصلت باردة شوية",
    "ملاحظة ممتازة على جودة الفتة وشكراً لكم",
    "الاوردر وصل ناقص كانز بيبسي",
  ];

  await complaintModel.bulkCreate(
    Array.from({ length: 20 }, (_, i) => {
      const status = complaintStatuses[i % complaintStatuses.length];
      return {
        ticket_code: `CMP-${2001 + i}`,
        customer_name: customers[i % customers.length].full_name,
        phone: customers[i % customers.length].phone,
        branch_id: branches[i % branches.length].id,
        description: complaintTexts[i % complaintTexts.length],
        status,
        priority: complaintPriorities[i % complaintPriorities.length],
        source: complaintSources[i % complaintSources.length],
        resolution_note: status === "resolved" || status === "closed" ? "تم التواصل مع العميل وتعويضه" : null,
        createdAt: daysAgo(i % 14, 15),
      };
    }),
  );

  console.log("Realistic 2-week Shawarma restaurant seed completed successfully!");
  await sequelize.close();
};

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

