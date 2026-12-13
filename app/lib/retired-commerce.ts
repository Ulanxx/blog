export function commerceGone() {
  return Response.json({ error: "课程已全部免费开放" }, { status: 410 });
}
