import { useEffect, useMemo, useState } from "react";
import {
  createTicket,
  deleteTicket,
  getTickets,
  updateTicket,
  type Ticket,
  type TicketInput,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "../api/incidentsApi";
import { getUsers, type User } from "../api/usersApi";
import HelpAssistantPage from "./HelpAssistantPage";
import "./IncidentsPage.css";

const emptyForm: TicketInput = {
  title: "",
  description: "",
  ticket_type: "incident",
  priority: "medium",
  status: "open",
  category: "",
  environment: "",
  affected_service: "",
  assigned_to_id: null,
};

const statusLabels: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  investigating: "Investigating",
  resolved: "Resolved",
  closed: "Closed",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function IncidentsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Ticket | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Ticket | null>(null);
  const [form, setForm] = useState<TicketInput>(emptyForm);

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const [ticketData, userData] = await Promise.all([getTickets(), getUsers()]);
      setTickets(ticketData);
      setUsers(userData);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to load tickets.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filteredTickets = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const matchesSearch =
        !needle ||
        [
          ticket.ticket_number,
          ticket.title,
          ticket.description,
          ticket.affected_service,
          ticket.assigned_to?.username,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(needle);
      return (
        matchesSearch &&
        (statusFilter === "all" || ticket.status === statusFilter) &&
        (priorityFilter === "all" || ticket.priority === priorityFilter)
      );
    });
  }, [tickets, search, statusFilter, priorityFilter]);

  const stats = {
    total: tickets.length,
    open: tickets.filter((ticket) => ticket.status === "open").length,
    active: tickets.filter((ticket) =>
      ["in_progress", "investigating"].includes(ticket.status)
    ).length,
    critical: tickets.filter(
      (ticket) => ticket.priority === "critical" && !["resolved", "closed"].includes(ticket.status)
    ).length,
  };

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  }

  function openEdit(ticket: Ticket) {
    setEditing(ticket);
    setForm({
      title: ticket.title,
      description: ticket.description,
      ticket_type: ticket.ticket_type,
      priority: ticket.priority,
      status: ticket.status,
      category: ticket.category || "",
      environment: ticket.environment || "",
      affected_service: ticket.affected_service || "",
      assigned_to_id: ticket.assigned_to?.id || null,
    });
    setShowForm(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      const saved = editing
        ? await updateTicket(editing.id, form)
        : await createTicket(form);
      setTickets((current) =>
        editing
          ? current.map((ticket) => (ticket.id === saved.id ? saved : ticket))
          : [saved, ...current]
      );
      setShowForm(false);
      setEditing(null);
      setForm({ ...emptyForm });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to save ticket.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(ticket: Ticket, status: TicketStatus) {
    try {
      const updated = await updateTicket(ticket.id, { status });
      setTickets((current) =>
        current.map((item) => (item.id === ticket.id ? updated : item))
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to update status.");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteTicket(deleteTarget.id);
      setTickets((current) => current.filter((ticket) => ticket.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Failed to delete ticket.");
    }
  }

  return (
    <div className="tickets-page">
      <div className="tickets-heading">
        <div>
          <h1>Incidents / Tickets</h1>
          <p>Track incidents, service requests, problems, and changes.</p>
        </div>
        <button className="primary-button" onClick={openCreate}>+ Create ticket</button>
      </div>

      {error && <div className="ticket-error">{error}</div>}

      <section className="ticket-stats">
        <article><span>Total tickets</span><strong>{stats.total}</strong></article>
        <article><span>Open</span><strong>{stats.open}</strong></article>
        <article><span>In progress</span><strong>{stats.active}</strong></article>
        <article><span>Critical active</span><strong>{stats.critical}</strong></article>
      </section>

      <section className="ticket-panel">
        <div className="ticket-toolbar">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search ticket number, title, service, or assignee"
          />
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All statuses</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
            <option value="all">All priorities</option>
            {(["low", "medium", "high", "critical"] as TicketPriority[]).map((priority) => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
          <button onClick={() => void loadData()}>Refresh</button>
        </div>

        {loading ? (
          <div className="ticket-empty">Loading tickets...</div>
        ) : filteredTickets.length === 0 ? (
          <div className="ticket-empty">
            <strong>No tickets found</strong>
            <span>Create your first ticket or adjust the filters.</span>
          </div>
        ) : (
          <div className="ticket-table-wrap">
            <table className="ticket-table">
              <thead>
                <tr>
                  <th>Ticket</th><th>Summary</th><th>Type</th><th>Priority</th>
                  <th>Status</th><th>Assignee</th><th>Created</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td><strong>{ticket.ticket_number}</strong></td>
                    <td>
                      <button className="ticket-title" onClick={() => openEdit(ticket)}>{ticket.title}</button>
                      <small>{ticket.affected_service || "No service specified"}</small>
                    </td>
                    <td>{ticket.ticket_type}</td>
                    <td><span className={`ticket-badge priority-${ticket.priority}`}>{ticket.priority}</span></td>
                    <td>
                      <select
                        className={`status-select status-${ticket.status}`}
                        value={ticket.status}
                        onChange={(event) => void handleStatusChange(ticket, event.target.value as TicketStatus)}
                      >
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </td>
                    <td>{ticket.assigned_to?.username || "Unassigned"}</td>
                    <td>{formatDate(ticket.created_at)}</td>
                    <td className="ticket-actions">
                      <button onClick={() => openEdit(ticket)}>Edit</button>
                      <button className="danger-button" onClick={() => setDeleteTarget(ticket)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="ticket-assistant-section">
        <div className="ticket-assistant-heading">
          <span>AI incident support</span>
          <h2>Investigate and document tickets with CloudOps Guide</h2>
          <p>
            Ask for diagnostic guidance, troubleshooting steps, or help turning
            technical details into a clear incident report.
          </p>
        </div>

        <HelpAssistantPage
          embedded
          contextLabel="Incidents / Tickets"
        />
      </section>

      {showForm && (
        <div className="ticket-modal-backdrop" role="presentation">
          <div className="ticket-modal" role="dialog" aria-modal="true">
            <div className="ticket-modal-header">
              <div><h2>{editing ? `Edit ${editing.ticket_number}` : "Create ticket"}</h2><p>Provide enough detail for the team to investigate.</p></div>
              <button className="icon-button" onClick={() => setShowForm(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label className="full-width">Description<textarea required rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              <label>Type<select value={form.ticket_type} onChange={(e) => setForm({ ...form, ticket_type: e.target.value as TicketType })}>
                {(["incident", "request", "problem", "change"] as TicketType[]).map((value) => <option key={value}>{value}</option>)}
              </select></label>
              <label>Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TicketPriority })}>
                {(["low", "medium", "high", "critical"] as TicketPriority[]).map((value) => <option key={value}>{value}</option>)}
              </select></label>
              {editing && <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TicketStatus })}>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label>}
              <label>Assignee<select value={form.assigned_to_id ?? ""} onChange={(e) => setForm({ ...form, assigned_to_id: e.target.value ? Number(e.target.value) : null })}>
                <option value="">Unassigned</option>{users.map((user) => <option key={user.id} value={user.id}>{user.username}</option>)}
              </select></label>
              <label>Category<input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Access, network, database..." /></label>
              <label>Environment<input value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })} placeholder="Production, staging..." /></label>
              <label className="full-width">Affected service<input value={form.affected_service} onChange={(e) => setForm({ ...form, affected_service: e.target.value })} placeholder="Web API, authentication, database..." /></label>
              <div className="ticket-modal-actions full-width">
                <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="primary-button" disabled={saving} type="submit">{saving ? "Saving..." : editing ? "Save changes" : "Create ticket"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="ticket-modal-backdrop" role="presentation">
          <div className="ticket-confirm" role="dialog" aria-modal="true">
            <h2>Delete {deleteTarget.ticket_number}?</h2>
            <p>This permanently removes “{deleteTarget.title}”.</p>
            <div className="ticket-modal-actions">
              <button onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="danger-button" onClick={() => void confirmDelete()}>Delete ticket</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
