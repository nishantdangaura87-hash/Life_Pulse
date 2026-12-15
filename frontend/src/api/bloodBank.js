import { api } from "./client";

export function getDashboard() {
  return api("/dashboard");
}

export function checkCompatibility(payload) {
  return api("/compatibility/check", { method: "POST", body: payload });
}

export function getInventory({ blood_group = "All", component = "All", status = "All", search = "" } = {}) {
  const params = new URLSearchParams();
  if (blood_group !== "All") params.set("blood_group", blood_group);
  if (component !== "All") params.set("component", component);
  if (status !== "All") params.set("status", status);
  if (search.trim()) params.set("search", search.trim());
  const qs = params.toString();
  return api(`/inventory${qs ? `?${qs}` : ""}`);
}

export function addBloodUnit(payload) {
  return api("/inventory", { method: "POST", body: payload });
}

export function reserveUnit24h(id) {
  return api(`/inventory/${id}/reserve`, { method: "POST" });
}

export function discardUnit(id, reason) {
  return api(`/inventory/${id}/discard`, { method: "POST", body: { reason } });
}

export function splitWholeBlood(id) {
  return api(`/inventory/${id}/split`, { method: "POST" });
}

export function deleteUnit(id) {
  return api(`/inventory/${id}`, { method: "DELETE" });
}

export function getDonors({ search = "", status = "All" } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status !== "All") params.set("status", status);
  const qs = params.toString();
  return api(`/donors${qs ? `?${qs}` : ""}`);
}

export function registerDonor(payload) {
  return api("/donors", { method: "POST", body: payload });
}

export function updateDonor(id, payload) {
  return api(`/donors/${id}`, { method: "PUT", body: payload });
}

export function deleteDonor(id) {
  return api(`/donors/${id}`, { method: "DELETE" });
}

export function getRequests({ status = "All", urgency = "All", search = "" } = {}) {
  const params = new URLSearchParams();
  if (status !== "All") params.set("status", status);
  if (urgency !== "All") params.set("urgency", urgency);
  if (search.trim()) params.set("search", search.trim());
  const qs = params.toString();
  return api(`/requests${qs ? `?${qs}` : ""}`);
}

export function createRequest(payload) {
  return api("/requests", { method: "POST", body: payload });
}

export function updateRequestStatus(id, status) {
  return api(`/requests/${id}/status`, { method: "PATCH", body: { status } });
}

export function deleteRequest(id) {
  return api(`/requests/${id}`, { method: "DELETE" });
}

export function getTransfers() {
  return api("/transfers");
}

export function createTransfer(payload) {
  return api("/transfers", { method: "POST", body: payload });
}

export function verifyHandoverPin(id, pin) {
  return api(`/transfers/${id}/verify-handover`, {
    method: "PATCH",
    body: { pin },
  });
}
