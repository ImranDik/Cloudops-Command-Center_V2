import { apiDelete, apiGet, apiPost, apiPut } from "./client";

export type TicketStatus =
  | "open"
  | "in_progress"
  | "investigating"
  | "resolved"
  | "closed";
export type TicketPriority = "low" | "medium" | "high" | "critical";
export type TicketType = "incident" | "request" | "problem" | "change";

export interface TicketUser {
  id: number;
  username: string;
}

export interface Ticket {
  id: number;
  ticket_number: string;
  title: string;
  description: string;
  ticket_type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  category: string | null;
  environment: string | null;
  affected_service: string | null;
  created_by: TicketUser | null;
  assigned_to: TicketUser | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface TicketInput {
  title: string;
  description: string;
  ticket_type: TicketType;
  priority: TicketPriority;
  status?: TicketStatus;
  category?: string;
  environment?: string;
  affected_service?: string;
  assigned_to_id?: number | null;
}

export function getTickets() {
  return apiGet<Ticket[]>("/tickets");
}

export function createTicket(input: TicketInput) {
  return apiPost<Ticket>("/tickets", input);
}

export function updateTicket(id: number, input: Partial<TicketInput>) {
  return apiPut<Ticket>(`/tickets/${id}`, input);
}

export function deleteTicket(id: number) {
  return apiDelete(`/tickets/${id}`);
}
