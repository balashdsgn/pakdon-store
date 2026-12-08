export function swipeAxis(
  left: number,
  down: number,
): "horizontal" | "vertical" | undefined {
  if (Math.max(Math.abs(left), Math.abs(down)) < 8) return;
  return Math.abs(left) > Math.abs(down) ? "horizontal" : "vertical";
}

export function swipeOffset(distance: number, width: number) {
  const threshold = width * 0.45;
  if (distance < 0) return Math.max(-12, distance * 0.12);
  return Math.min(
    width,
    distance > threshold ? threshold + (distance - threshold) * 0.4 : distance,
  );
}

export function swipeOutcome(
  distance: number,
  velocity: number,
  width: number,
  reveal: number,
): "remove" | "open" | "close" {
  if (
    width > 0 &&
    (distance > width * 0.45 || (distance > 16 && velocity > 0.6))
  )
    return "remove";
  return distance >= reveal ? "open" : "close";
}
