export function ok(res, data, meta, status = 200) {
  const body = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}
export const created = (res, data, meta) => ok(res, data, meta, 201);
export const paginationMeta = (total, page, limit) => ({
  total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)),
});
