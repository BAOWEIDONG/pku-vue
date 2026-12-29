import { DEMAND_STATUS } from "@/constants";

export function demandStatusMeta(demand) {
  if (!demand) return DEMAND_STATUS.pending;
  if (demand.status === "cancelled") return DEMAND_STATUS.cancelled;
  if (demand.status === "closed") return DEMAND_STATUS.closed;
  if (demand.convertedAppointmentId) return DEMAND_STATUS.converted;
  return DEMAND_STATUS[demand.status] || DEMAND_STATUS.pending;
}
