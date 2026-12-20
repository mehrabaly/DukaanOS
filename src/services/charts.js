import Chart from "chart.js/auto";
import { supabase } from "./supabase.js";

// ==========================================
// DUKAANOS — FINANCIAL CHARTS
// ==========================================

const activeCharts = new Set();

function money(value) {
    return "Rs " + Number(value || 0).toLocaleString(
        "en-PK",
        { maximumFractionDigits: 2 }
    );
}

// ==========================================
// THEME COLOURS
// ==========================================

function colours() {

    const dark =
        document.documentElement.dataset.theme === "dark";

    return dark
        ? {
            revenue: "#D9AD7C",
            expenses: "#D98673",
            gross: "#A9B994",
            net: "#F1D6AC",
            text: "#F2E5D7",
            muted: "#C6B2A1",
            grid: "#503B30",
            tooltip: "#241912",
            border: "#785A45"
        }
        : {
            revenue: "#83532F",
            expenses: "#AD4938",
            gross: "#597542",
            net: "#472A19",
            text: "#382419",
            muted: "#765E4D",
            grid: "#E5D7C9",
            tooltip: "#382419",
            border: "#A98A70"
        };
}

// ==========================================
// DATE HELPERS
// ==========================================

function pakistanDate() {

    return new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Karachi"
    }).format(new Date());
}

function previousDays(count) {

    const current = new Date(
        pakistanDate() + "T00:00:00Z"
    );

    const dates = [];

    for (let i = count - 1; i >= 0; i--) {

        const date = new Date(current);

        date.setUTCDate(
            date.getUTCDate() - i
        );

        dates.push(
            date.toISOString().slice(0, 10)
        );
    }

    return dates;
}

// ==========================================
// CHART PANEL
// ==========================================

function createPanel(title, description) {

    const panel = document.createElement("div");

    panel.className = "panel financial-chart";

    panel.innerHTML = `
        <div class="row">
            <div>
                <h2></h2>
                <p style="margin-top:5px;"></p>
            </div>

            <button type="button" class="chart-toggle">
                Line chart
            </button>
        </div>

        <div style="
            position:relative;
            width:100%;
            height:clamp(280px,35vw,390px);
            margin-top:20px;
        ">
            <canvas role="img"></canvas>
        </div>

        <small style="
            display:block;
            margin-top:12px;
        ">
            Select a legend item to show or hide a dataset.
            All amounts are in Pakistani rupees.
        </small>
    `;

    panel.querySelector("h2").textContent = title;
    panel.querySelector("p").textContent = description;

    panel.querySelector("canvas").setAttribute(
        "aria-label",
        title
    );

    return panel;
}

// ==========================================
// FINANCIAL DATASETS
// ==========================================

function datasets(records, palette) {

    const fields = [
        ["Revenue", "revenue", palette.revenue],
        ["Expenses", "expenses", palette.expenses],
        ["Gross profit", "gross_profit", palette.gross],
        ["Net profit / loss", "net_profit", palette.net]
    ];

    return fields.map(([label, field, colour]) => ({

        label,

        data: records.map(record =>
            Number(record[field] ?? 0)
        ),

        backgroundColor: colour,

        borderColor: colour,

        borderWidth: 2,

        borderRadius: 4,

        maxBarThickness: 44,

        pointRadius: 4,

        pointHoverRadius: 7,

        tension: 0.25,

        fill: false

    }));
}

// ==========================================
// BUILD INTERACTIVE CHART
// ==========================================

function renderChart(panel, labels, records) {

    const canvas = panel.querySelector("canvas");

    const toggle = panel.querySelector(".chart-toggle");

    let chartType = "bar";

    let chart;

    function draw() {

        const palette = colours();

        const hidden = chart
            ? chart.data.datasets.map(
                (_, i) => !chart.isDatasetVisible(i)
            )
            : [];

        if (chart) {
            chart.destroy();
        }

        const series = datasets(records, palette);

        series.forEach((dataset, index) => {
            dataset.hidden = hidden[index] ?? false;
        });

        chart = new Chart(canvas, {

            type: chartType,

            data: {
                labels,
                datasets: series
            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                animation: {
                    duration: window.matchMedia(
                        "(prefers-reduced-motion: reduce)"
                    ).matches ? 0 : 450
                },

                interaction: {
                    mode: "index",
                    intersect: false
                },

                plugins: {

                    legend: {

                        position: "bottom",

                        labels: {

                            color: palette.text,

                            usePointStyle: true,

                            pointStyle: "circle",

                            padding: 18,

                            boxWidth: 10,

                            font: {
                                size: 12
                            }
                        }
                    },

                    tooltip: {

                        backgroundColor: palette.tooltip,

                        titleColor: "#FFFFFF",

                        bodyColor: "#F5E8DA",

                        borderColor: palette.border,

                        borderWidth: 1,

                        padding: 14,

                        cornerRadius: 8,

                        callbacks: {

                            label(context) {

                                return (
                                    context.dataset.label +
                                    ": " +
                                    money(context.parsed.y)
                                );
                            }
                        }
                    }
                },

                scales: {

                    x: {

                        grid: {
                            display: false
                        },

                        border: {
                            color: palette.grid
                        },

                        ticks: {

                            color: palette.muted,

                            autoSkip: true,

                            maxRotation: 45,

                            minRotation: 0
                        }
                    },

                    y: {

                        beginAtZero: true,

                        grid: {

                            color(context) {

                                return context.tick.value === 0
                                    ? palette.muted
                                    : palette.grid;
                            }
                        },

                        border: {
                            display: false
                        },

                        ticks: {

                            color: palette.muted,

                            callback(value) {

                                return "Rs " +
                                    new Intl.NumberFormat(
                                        "en-GB",
                                        {
                                            notation: "compact",
                                            maximumFractionDigits: 1
                                        }
                                    ).format(value);
                            }
                        }
                    }
                }
            }
        });
    }

    draw();

    toggle.addEventListener("click", () => {

        chartType = chartType === "bar"
            ? "line"
            : "bar";

        toggle.textContent = chartType === "bar"
            ? "Line chart"
            : "Bar chart";

        draw();
    });

    activeCharts.add({

        panel,

        redraw: draw,

        destroy() {
            chart?.destroy();
        }
    });
}

// ==========================================
// DASHBOARD — LAST SEVEN DAYS
// ==========================================

async function dashboardChart(content) {

    const dates = previousDays(7);

    const { data, error } = await supabase

        .from("daily_financial_reports")

        .select(
            "report_date,revenue,expenses,gross_profit,net_profit"
        )

        .gte("report_date", dates[0])

        .lte("report_date", dates[6])

        .order("report_date");

    if (error) throw error;

    if (!content.isConnected) return;

    const records = dates.map(date => {

        return data.find(
            record => record.report_date === date
        ) ?? {
            revenue: 0,
            expenses: 0,
            gross_profit: 0,
            net_profit: 0
        };
    });

    const labels = dates.map(date =>

        new Date(date + "T00:00:00Z")
            .toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                timeZone: "UTC"
            })

    );

    const panel = createPanel(
        "Business performance",
        "Financial overview for the last seven days"
    );

    const summary = content.querySelector(".grid");

    if (summary) {
        summary.after(panel);
    } else {
        content.prepend(panel);
    }

    renderChart(panel, labels, records);
}

// ==========================================
// MONTHLY AND YEARLY REPORTS
// ==========================================

function reportChart(content, yearly, rows) {

    if (!content.isConnected) return;

    const records = rows.slice(0, 12).reverse();

    const panel = createPanel(

        yearly
            ? "Yearly financial performance"
            : "Monthly financial performance",

        yearly
            ? "Latest 12 recorded years, where available"
            : "Latest 12 recorded months, where available"
    );

    const tabs = content.querySelector(".tabs");

    if (tabs) {
        tabs.after(panel);
    } else {
        content.prepend(panel);
    }

    if (!records.length) {

        panel.innerHTML = `
            <h2>Financial performance</h2>

            <p style="padding:30px 0;">
                No financial records available yet.
                Record a sale or expense to generate your graph.
            </p>
        `;

        return;
    }

    const labels = records.map(record => {

        if (yearly) {
            return String(record.report_year);
        }

        const date = new Date(
            record.report_month.slice(0, 7) +
            "-01T00:00:00Z"
        );

        return date.toLocaleDateString("en-GB", {
            month: "short",
            year: "numeric",
            timeZone: "UTC"
        });
    });

    renderChart(panel, labels, records);
}

// ==========================================
// MAIN CHART LOADER
// ==========================================

export async function mountCharts(
    content,
    index,
    profile,
    rows = []
) {

    if (!["owner", "admin"].includes(profile?.role)) {
        return;
    }

    if (!content.isConnected) return;

    try {

        if (index === 0) {
            await dashboardChart(content);
        }

        if (index === 6 || index === 9) {
            reportChart(content, index === 9, rows);
        }

    } catch (error) {

        console.error(
            "Chart loading failed:",
            error.message
        );

        if (content.isConnected) {

            content.querySelector(
                ".financial-chart"
            )?.remove();

            const message = document.createElement("div");

            message.className = "panel";

            message.textContent =
                "Unable to load the financial graph. Please refresh.";

            content.append(message);
        }
    }
}

// ==========================================
// AUTOMATIC THEME UPDATES
// ==========================================

const themeObserver = new MutationObserver(() => {

    activeCharts.forEach(entry => {

        if (entry.panel.isConnected) {
            entry.redraw();
        }
    });
});

themeObserver.observe(
    document.documentElement,
    {
        attributes: true,
        attributeFilter: ["data-theme"]
    }
);

// ==========================================
// CLEAN UP CHARTS DURING NAVIGATION
// ==========================================

const navigationObserver = new MutationObserver(() => {

    activeCharts.forEach(entry => {

        if (!entry.panel.isConnected) {

            entry.destroy();

            activeCharts.delete(entry);
        }
    });
});

navigationObserver.observe(
    document.querySelector("#app"),
    {
        childList: true,
        subtree: true
    }
);