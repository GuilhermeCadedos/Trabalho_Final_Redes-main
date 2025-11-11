let chartData = [];
let mainChart;
let selectedSeries = [
  "Consultas Especializadas",
  "Exames de PSA",
  "Biópsias de Próstata",
];

const colors = {
  "Consultas Especializadas": "#007bff",
  "Exames de PSA": "#17a2b8",
  "Biópsias de Próstata": "#28a745",
};

function parseCSV(csvText) {
  const lines = csvText.trim().split("\n");
  const headers = lines
    .shift()
    .split(";")
    .map((h) => h.trim().replace(/"/g, ""));

  const months = headers.slice(1);
  const monthlyData = months.map((month) => ({ Mês: month }));

  const procedureMap = {
    "0201010410 BIOPSIA DE PROSTATA": "Biópsias de Próstata",
    "0202030105 DOSAGEM DE ANTIGENO PROSTATICO ESPECIFICO (PSA)":
      "Exames de PSA",
    "0301010072 CONSULTA MEDICA EM ATENCAO ESPECIALIZADA":
      "Consultas Especializadas",
  };

  lines.forEach((line) => {
    const values = line.split(";");
    const procedureNameRaw = values.shift().trim().replace(/"/g, "");
    const cleanProcedureName = procedureMap[procedureNameRaw];

    if (cleanProcedureName) {
      values.forEach((value, index) => {
        const count = parseInt(value.trim().replace(/"/g, "") || "0");
        monthlyData[index][cleanProcedureName] = count;
      });
    }
  });

  chartData = monthlyData;
  createTable();
  createSeriesSelector();
}

async function loadData() {
  try {
    const response = await fetch("dados.csv");
    const csvText = await response.text();
    parseCSV(csvText);
    return true;
  } catch (error) {
    console.error("Erro ao carregar ou processar dados.csv:", error);
    return false;
  }
}

function getChartConfig() {
  const labels = chartData.map((item) => item.Mês);
  const datasets = selectedSeries.map((series) => {
    const data = chartData.map((item) => item[series]);
    const isLine = series === "Biópsias de Próstata";
    return {
      label: series,
      data: data,
      backgroundColor: isLine ? colors[series] + "40" : colors[series],
      borderColor: colors[series],
      type: isLine ? "line" : "bar",
      yAxisID: isLine ? "y1" : "y",
      borderWidth: 2,
      fill: isLine,
      tension: 0.4,
      pointRadius: isLine ? 5 : 0,
      pointHoverRadius: isLine ? 7 : 0,
    };
  });

  return {
    type: "bar",
    data: {
      labels: labels,
      datasets: datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: "top",
          labels: {
            usePointStyle: true,
          },
        },
        tooltip: {
          mode: "index",
          intersect: false,
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: "Mês",
          },
          grid: {
            display: false,
          },
          stacked: false,
        },
        y: {
          type: "linear",
          display: true,
          position: "left",
          title: {
            display: true,
            text: "Consultas / Exames PSA (Volume Maior)",
          },
          ticks: {
            beginAtZero: true,
            callback: function (value) {
              return value.toLocaleString("pt-BR");
            },
          },
          stacked: false,
        },
        y1: {
          type: "linear",
          display: true,
          position: "right",
          title: {
            display: true,
            text: "Biópsias de Próstata (Volume Menor)",
            color: colors["Biópsias de Próstata"],
          },
          grid: {
            drawOnChartArea: false, // Só desenha o grid para o eixo 'y' principal
          },
          ticks: {
            beginAtZero: true,
            stepSize: 5,
          },
          stacked: false,
        },
      },
    },
  };
}

function renderChart() {
  const chartElement = document.getElementById("mainChart");
  if (!chartElement) return;

  if (mainChart) {
    mainChart.destroy();
  }

  const ctx = document.getElementById("mainChart").getContext("2d");
  mainChart = new Chart(ctx, getChartConfig());
}

function createSeriesSelector() {
  const selector = document.getElementById("seriesSelector");
  const allSeries = Object.keys(colors);
  selector.innerHTML = allSeries
    .map((series) => {
      const isChecked = selectedSeries.includes(series) ? "checked" : "";
      return `
      <div class="series-checkbox" role="checkbox" aria-checked="${selectedSeries.includes(
        series
      )}">
        <input type="checkbox" id="${series.replace(
          /\s/g,
          ""
        )}" value="${series}" ${isChecked} onclick="toggleSeries('${series}')" >
        <label for="${series.replace(/\s/g, "")}">
            <span class="color-dot" style="background-color: ${
              colors[series]
            }"></span>
            ${series}
        </label>
      </div>
    `;
    })
    .join("");
}

function toggleSeries(seriesName) {
  const index = selectedSeries.indexOf(seriesName);
  if (index > -1) {
    selectedSeries.splice(index, 1);
  } else {
    selectedSeries.push(seriesName);
  }

  // Re-renderiza o gráfico com as séries atualizadas
  renderChart();

  // Atualiza o estado ARIA para acessibilidade
  const checkboxDiv = document.querySelector(
    `[aria-checked="${!selectedSeries.includes(seriesName)}"]`
  );
  if (checkboxDiv) {
    checkboxDiv.setAttribute(
      "aria-checked",
      selectedSeries.includes(seriesName)
    );
  }
}

// Inicia o carregamento de dados e o gráfico quando a página carrega
document.addEventListener("DOMContentLoaded", () => {
  loadData().then((success) => {
    if (success) {
      renderChart();
    }
  });

  // Funcionalidade do Hamburger Menu
  const hamburger = document.getElementById("hamburger");
  const navLinks = document.getElementById("navLinks");
  if (hamburger && navLinks) {
    hamburger.addEventListener("click", () => {
      navLinks.classList.toggle("active");
      const isExpanded = navLinks.classList.contains("active");
      hamburger.setAttribute("aria-expanded", isExpanded);
    });
  }
});

function createTable() {
  const table = document.getElementById("dataTable");
  const allColumns = Object.keys(chartData[0]);
  const dataColumns = allColumns.slice(1);

  let headerHTML = `<tr>${allColumns
    .map((c) => `<th>${c}</th>`)
    .join("")}</tr>`;

  // 🚨 MUDANÇA AQUI: Adiciona o atributo data-label
  let bodyHTML = chartData
    .map(
      (item) =>
        `<tr>${allColumns
          .map(
            (c) =>
              `<td data-label="${c}">${
                item[c] === undefined ? 0 : item[c]
              }</td>`
          )
          .join("")}</tr>`
    )
    .join("");

  const totals = {};
  dataColumns.forEach((col) => {
    totals[col] = chartData.reduce((sum, item) => sum + (item[col] || 0), 0);
  });

  // 🚨 MUDANÇA AQUI: Adiciona a classe "total-row" e remove o estilo inline
  bodyHTML += `<tr class="total-row"><td>Total</td>${dataColumns
    .map((c) => `<td>${totals[c]}</td>`)
    .join("")}</tr>`;

  table.innerHTML = `<thead>${headerHTML}</thead><tbody>${bodyHTML}</tbody>`;
}

// =======================================
// CAROUSEL FUNCTIONALITY (NOVA FUNÇÃO)
// =======================================

/**
 * Rola o carrossel horizontalmente.
 * @param {number} direction - 1 para próximo slide, -1 para slide anterior.
 */
function scrollCarousel(direction) {
  const carousel = document.getElementById("infoCarousel");
  if (!carousel || carousel.children.length === 0) return;

  // Usa o primeiro slide como referência para o tamanho do passo
  const firstSlide = carousel.children[0];
  const slideWidth = firstSlide.offsetWidth; // Largura do slide
  const gap = 32; // Gap usado no CSS em telas maiores (2rem)

  // Calcula o passo de rolagem. Uso 1.05 para garantir que ele ultrapasse a linha do snap.
  let scrollStep = slideWidth + gap;

  // Calcula a nova posição de scroll
  let newScrollPosition = carousel.scrollLeft + direction * scrollStep;

  // Garantir que a rolagem não exceda os limites
  if (newScrollPosition < 0) {
    newScrollPosition = 0;
  } else if (newScrollPosition > carousel.scrollWidth - carousel.clientWidth) {
    newScrollPosition = carousel.scrollWidth - carousel.clientWidth;
  }

  carousel.scroll({
    left: newScrollPosition,
    behavior: "smooth",
  });
}
