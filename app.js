"use strict";

const duration = 60;
const step = 0.05;
const capacity = 100;
const growthA = 0.8;
const growthB = 0.6;

function simulate(initialA, initialB, alpha, beta) {
  function rates(a, b) {
    return [
      growthA * a * (1 - (a + alpha * b) / capacity),
      growthB * b * (1 - (b + beta * a) / capacity),
    ];
  }

  let a = initialA;
  let b = initialB;
  const points = [[a, b]];

  // Fourth-order Runge–Kutta advances both populations from the same state.
  for (let index = 0; index < duration / step; index += 1) {
    const [a1, b1] = rates(a, b);
    const [a2, b2] = rates(a + step * a1 / 2, b + step * b1 / 2);
    const [a3, b3] = rates(a + step * a2 / 2, b + step * b2 / 2);
    const [a4, b4] = rates(a + step * a3, b + step * b3);
    a += step * (a1 + 2 * a2 + 2 * a3 + a4) / 6;
    b += step * (b1 + 2 * b2 + 2 * b3 + b4) / 6;
    points.push([a, b]);
  }

  return points;
}

const canvas = document.querySelector("#chart");
const context = canvas.getContext("2d");
const form = document.querySelector("#parameters");
const inputs = [...form.querySelectorAll('input[type="range"]')];
const summary = document.querySelector("#chart-summary");
let points;

function drawChart() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

  const left = 30;
  const right = width - 13;
  const top = 27;
  const bottom = height - 47;
  const x = (time) => left + time / duration * (right - left);
  const y = (population) => bottom - population / 150 * (bottom - top);

  context.font = "12px system-ui, sans-serif";
  context.fillStyle = "#506159";
  context.strokeStyle = "#e2e9e0";
  context.textBaseline = "middle";
  context.textAlign = "right";

  for (let value = 0; value <= 150; value += 30) {
    const position = y(value);
    context.beginPath();
    context.moveTo(left, position);
    context.lineTo(right, position);
    context.stroke();
    context.fillText(value, left - 7, position);
  }

  context.textAlign = "center";
  for (let time = 0; time <= duration; time += width < 400 ? 15 : 10) {
    context.fillText(time, x(time), bottom + 14);
  }
  context.fillText("时间（模型单位）", (left + right) / 2, height - 9);
  context.textAlign = "left";
  context.fillText("种群数量", 0, 9);

  ["#23563e", "#a95430"].forEach((color, species) => {
    context.beginPath();
    context.strokeStyle = color;
    context.lineWidth = 2.5;
    context.lineJoin = "round";
    context.setLineDash(species === 0 ? [] : [7, 5]);

    points.forEach((pair, index) => {
      const positionX = x(index * step);
      const positionY = y(pair[species]);
      if (index === 0) context.moveTo(positionX, positionY);
      else context.lineTo(positionX, positionY);
    });

    context.stroke();
  });
}

function update() {
  const values = inputs.map((input) => {
    const value = input.valueAsNumber;
    document.querySelector(`#value-${input.id}`).value =
      input.step === "0.05" ? value.toFixed(2) : String(value);
    return value;
  });

  points = simulate(...values);
  const [a, b] = points.at(-1);
  const format = (value) => value > 0 && value < 0.05 ? "< 0.1" : value.toFixed(1);
  summary.textContent = `时间 ${duration} 时，物种 A 为 ${format(a)}，物种 B 为 ${format(b)}。`;
  drawChart();
}

form.addEventListener("input", update);
form.addEventListener("reset", () => requestAnimationFrame(update));
update();
new ResizeObserver(drawChart).observe(canvas);
