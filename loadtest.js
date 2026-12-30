import http from "k6/http";
import encoding from "k6/encoding";
import { check, group, sleep } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";
const BASIC_AUTH = encoding.b64encode(
  "ATLAS_CONO_CREP_2027:ABDELRHMAN_ELSHAER_ABDALLAH_RAFAT_@TANTA@SHIBEN_2027",
);

const errorRate = new Rate("custom_error_rate");
const orderCreateDuration = new Trend("order_create_duration");
const menuFetchDuration = new Trend("menu_fetch_duration");
const analyticsDuration = new Trend("analytics_duration");
const aiChatDuration = new Trend("ai_chat_duration");
const ordersCreatedCount = new Counter("orders_created_total");

export const options = {
  scenarios: {
    customers_browsing_and_ordering: {
      executor: "ramping-vus",
      exec: "customerFlow",
      startVUs: 2,
      stages: [
        { duration: "30s", target: 20 },
        { duration: "1m", target: 50 },
        { duration: "1m", target: 50 },
        { duration: "30s", target: 0 },
      ],
    },
    kitchen_and_cashier_operations: {
      executor: "constant-vus",
      exec: "staffFlow",
      vus: 10,
      duration: "3m",
    },
    manager_dashboard_analytics: {
      executor: "constant-vus",
      exec: "managerFlow",
      vus: 5,
      duration: "3m",
    },
    ai_chat_load: {
      executor: "ramping-vus",
      exec: "aiChatFlow",
      startVUs: 2,
      stages: [
        { duration: "20s", target: 25 },
        { duration: "40s", target: 50 },
        { duration: "20s", target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<1500"],
    custom_error_rate: ["rate<0.05"],
  },
};

const apiHeaders = (token = null) => ({
  "Content-Type": "application/json",
  Authorization: token ? `Bearer ${token}` : `Basic ${BASIC_AUTH}`,
});

export function setup() {
  const loginRes = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({
      email: __ENV.OWNER_EMAIL || "owner@shawarma.com",
      password: __ENV.OWNER_PASSWORD || "123456",
    }),
    { headers: apiHeaders() },
  );

  const loginBody = loginRes.json();
  const token = loginBody?.data?.token || loginBody?.token || null;

  const menuRes = http.get(`${BASE_URL}/menu`, { headers: apiHeaders() });
  const menuData = menuRes.json()?.data || [];

  let branchId = null;
  let productId = null;
  let productSizeId = null;

  for (const cat of menuData) {
    if (!branchId && cat.branch_id) branchId = cat.branch_id;
    if (cat.products && cat.products.length > 0) {
      const p = cat.products[0];
      if (p.sizes && p.sizes.length > 0) {
        productId = p.id;
        productSizeId = p.sizes[0].product_size?.id || p.sizes[0].id;
        break;
      }
    }
  }

  return { token, branchId, productId, productSizeId };
}

export function customerFlow(data) {
  group("Customer: Browse Menu & Preview/Create Order", () => {
    const menuRes = http.get(`${BASE_URL}/menu`, { headers: apiHeaders() });
    menuFetchDuration.add(menuRes.timings.duration);
    const menuOk = check(menuRes, { "GET /menu 200": (r) => r.status === 200 });
    errorRate.add(!menuOk);

    if (data.branchId && data.productId && data.productSizeId) {
      const payload = JSON.stringify({
        branch_id: data.branchId,
        order_type: "pickup",
        source: "web",
        items: [
          {
            product_id: data.productId,
            product_size_id: data.productSizeId,
            quantity: 1,
          },
        ],
      });

      const previewRes = http.post(`${BASE_URL}/order/preview`, payload, {
        headers: apiHeaders(),
      });
      const previewOk = check(previewRes, {
        "POST /order/preview 200": (r) => r.status === 200,
      });
      errorRate.add(!previewOk);

      if (Math.random() < 0.35) {
        const orderPayload = JSON.stringify({
          branch_id: data.branchId,
          order_type: "pickup",
          source: "web",
          full_name: `Load Test Customer ${__VU}`,
          phone: "01025000001",
          items: [
            {
              product_id: data.productId,
              product_size_id: data.productSizeId,
              quantity: 1,
            },
          ],
        });

        const createRes = http.post(`${BASE_URL}/order`, orderPayload, {
          headers: apiHeaders(),
        });
        orderCreateDuration.add(createRes.timings.duration);
        const createOk = check(createRes, {
          "POST /order 201": (r) => r.status === 201,
        });
        errorRate.add(!createOk);
        if (createOk) ordersCreatedCount.add(1);
      }

      if (Math.random() < 0.1) {
        const complaintRes = http.post(
          `${BASE_URL}/complaints`,
          JSON.stringify({
            customer_name: `Load Test Customer ${__VU}`,
            phone: "01025000001",
            branch_id: data.branchId,
            description: "Load test complaint check",
          }),
          { headers: apiHeaders() },
        );
        check(complaintRes, {
          "POST /complaints 201": (r) => r.status === 201,
        });
      }
    }
  });

  sleep(1);
}

export function staffFlow(data) {
  if (!data.token) {
    sleep(1);
    return;
  }

  group("Staff: KDS & Cashier Operations", () => {
    const ordersRes = http.get(`${BASE_URL}/order?limit=10`, {
      headers: apiHeaders(data.token),
    });
    const ordersOk = check(ordersRes, {
      "GET /order 200": (r) => r.status === 200,
    });
    errorRate.add(!ordersOk);

    const stationsRes = http.get(`${BASE_URL}/kitchen-stations`, {
      headers: apiHeaders(data.token),
    });
    check(stationsRes, { "GET /kitchen-stations 200": (r) => r.status === 200 });

    const shiftRes = http.get(`${BASE_URL}/shifts/current`, {
      headers: apiHeaders(data.token),
    });
    check(shiftRes, { "GET /shifts/current 200": (r) => r.status === 200 });

    const customersRes = http.get(`${BASE_URL}/customers?limit=10`, {
      headers: apiHeaders(data.token),
    });
    check(customersRes, { "GET /customers 200": (r) => r.status === 200 });

    const complaintsRes = http.get(`${BASE_URL}/complaints?limit=10`, {
      headers: apiHeaders(data.token),
    });
    check(complaintsRes, { "GET /complaints 200": (r) => r.status === 200 });

    const ordersList = ordersRes.json()?.data?.rows || ordersRes.json()?.data || [];
    if (Array.isArray(ordersList) && ordersList.length > 0) {
      const targetOrder = ordersList[0];
      const targetItem = targetOrder.items?.[0];
      if (targetOrder.id && targetItem?.id) {
        const itemRes = http.patch(
          `${BASE_URL}/order/${targetOrder.id}/items/${targetItem.id}/status`,
          JSON.stringify({ item_status: "ready" }),
          { headers: apiHeaders(data.token) },
        );
        check(itemRes, {
          "PATCH /order/:id/items/:itemId/status 200": (r) => r.status === 200,
        });
      }
      if (targetOrder.id && targetOrder.payment_status === "unpaid") {
        const payRes = http.post(
          `${BASE_URL}/order/${targetOrder.id}/payments`,
          JSON.stringify({
            payments: [{ method: "cash", amount: Number(targetOrder.total_amount) || 100 }],
          }),
          { headers: apiHeaders(data.token) },
        );
        check(payRes, {
          "POST /order/:id/payments 200/201": (r) => r.status === 200 || r.status === 201,
        });
      }
    }
  });

  sleep(1.5);
}

export function managerFlow(data) {
  if (!data.token) {
    sleep(1);
    return;
  }

  group("Manager: Sales & Analytics Dashboard", () => {
    const overviewRes = http.get(`${BASE_URL}/analytics/overview?range=week`, {
      headers: apiHeaders(data.token),
    });
    analyticsDuration.add(overviewRes.timings.duration);
    const overviewOk = check(overviewRes, {
      "GET /analytics/overview 200": (r) => r.status === 200,
    });
    errorRate.add(!overviewOk);

    const revRes = http.get(`${BASE_URL}/analytics/revenue-chart?range=week`, {
      headers: apiHeaders(data.token),
    });
    check(revRes, { "GET /analytics/revenue-chart 200": (r) => r.status === 200 });

    const ordersChartRes = http.get(`${BASE_URL}/analytics/orders-chart?range=week`, {
      headers: apiHeaders(data.token),
    });
    check(ordersChartRes, { "GET /analytics/orders-chart 200": (r) => r.status === 200 });

    const salesRes = http.get(`${BASE_URL}/sales?page=1&limit=10`, {
      headers: apiHeaders(data.token),
    });
    check(salesRes, { "GET /sales 200": (r) => r.status === 200 });
  });

  sleep(2);
}

export function aiChatFlow() {
  group("AI: Customer Chat Load (up to 50 VUs)", () => {
    const aiRes = http.post(
      `${BASE_URL}/ai/chat`,
      JSON.stringify({
        message: "عايز اعرف اسعار شاورما الفراخ المتاحة",
        customer_name: `AI Load User ${__VU}`,
      }),
      { headers: apiHeaders(), timeout: "30s" },
    );
    aiChatDuration.add(aiRes.timings.duration);
    const aiOk = check(aiRes, { "POST /ai/chat 200": (r) => r.status === 200 });
    errorRate.add(!aiOk);
  });

  sleep(2);
}

export function handleSummary(data) {
  const totalReqs = data.metrics.http_reqs?.values?.count || 0;
  const rps = (data.metrics.http_reqs?.values?.rate || 0).toFixed(2);
  const failRate = ((data.metrics.http_req_failed?.values?.rate || 0) * 100).toFixed(2);
  const p95 = (data.metrics.http_req_duration?.values?.["p(95)"] || 0).toFixed(2);
  const avg = (data.metrics.http_req_duration?.values?.avg || 0).toFixed(2);
  const menuP95 = (data.metrics.menu_fetch_duration?.values?.["p(95)"] || 0).toFixed(2);
  const orderP95 = (data.metrics.order_create_duration?.values?.["p(95)"] || 0).toFixed(2);
  const analyticsP95 = (data.metrics.analytics_duration?.values?.["p(95)"] || 0).toFixed(2);
  const aiAvg = (data.metrics.ai_chat_duration?.values?.avg || 0).toFixed(2);
  const aiP95 = (data.metrics.ai_chat_duration?.values?.["p(95)"] || 0).toFixed(2);
  const ordersCreated = data.metrics.orders_created_total?.values?.count || 0;

  const report = `
============================================================
              RIVOOO SYS - K6 LOAD TEST REPORT
============================================================
Total Requests       : ${totalReqs}
Throughput (RPS)     : ${rps} req/s
Failed Request Rate  : ${failRate}%
Overall Avg Latency  : ${avg} ms
Overall p95 Latency  : ${p95} ms
------------------------------------------------------------
Scenario Breakdown (p95):
  GET /menu          : ${menuP95} ms
  POST /order        : ${orderP95} ms
  GET /analytics/*   : ${analyticsP95} ms
  POST /ai/chat avg  : ${aiAvg} ms
  POST /ai/chat p95  : ${aiP95} ms
Orders Created       : ${ordersCreated}
============================================================
`;

  return {
    stdout: report,
    "loadtest-report.json": JSON.stringify(data, null, 2),
  };
}
