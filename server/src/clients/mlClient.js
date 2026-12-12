// Client gọi ML API (spec 004, plan D-B4). Khung: chưa cài đặt.
export class MlBadRequest extends Error {}
export class MlUnavailable extends Error {}

export function createMlClient(_options) {
  throw new Error("not implemented");
}
