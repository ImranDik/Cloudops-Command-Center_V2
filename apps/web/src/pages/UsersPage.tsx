import { useEffect, useState } from "react";
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
  type User,
} from "../api/usersApi";
import DataTable from "../components/DataTable";
import ConfirmModal from "../components/ConfirmModal";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    password: "",
    role: "user",
  });

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const [editForm, setEditForm] = useState({
    username: "",
    email: "",
    password: "",
    role: "",
  });

  const savedUser = localStorage.getItem("current_user");
  const currentUser = savedUser ? JSON.parse(savedUser) : null;
  const isAdmin = currentUser?.role?.toLowerCase() === "admin";

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");
      const data = await getUsers();
      setUsers(data);
    } catch {
      setError("Failed to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleDeleteUser() {
    if (!deleteTarget) return;

    try {
      await deleteUser(deleteTarget.id);
      setUsers((currentUsers) =>
        currentUsers.filter((user) => user.id !== deleteTarget.id)
      );
      setDeleteTarget(null);
    } catch {
      setError("Failed to delete user.");
    }
  }

  async function handleChangeRole(user: User) {
    const roles = ["admin", "engineer", "viewer", "user"];
    const currentIndex = roles.indexOf(user.role);
    const nextRole = roles[(currentIndex + 1) % roles.length];

    try {
      const updatedUser = await updateUser(user.id, {
        username: user.username,
        email: user.email,
        role: nextRole,
      });

      setUsers((currentUsers) =>
        currentUsers.map((currentUser) =>
          currentUser.id === user.id ? updatedUser : currentUser
        )
      );
    } catch {
      setError("Failed to update user role.");
    }
  }

  async function handleCreateUser(event: React.FormEvent) {
    event.preventDefault();

    try {
      setError("");

      const createdUser = await createUser(newUser);

      setUsers((currentUsers) => [...currentUsers, createdUser]);

      setNewUser({
        username: "",
        email: "",
        password: "",
        role: "user",
      });
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Failed to create user.");
      }
    }
  }

  async function handleSaveEdit(event: React.FormEvent) {
    event.preventDefault();

    if (!editingUser) return;

    try {
      setError("");

      const updatePayload: {
        username: string;
        email: string;
        role: string;
        password?: string;
      } = {
        username: editForm.username,
        email: editForm.email,
        role: editForm.role,
      };

      if (editForm.password.trim()) {
        updatePayload.password = editForm.password;
      }

      const updatedUser = await updateUser(editingUser.id, updatePayload);

      setUsers((currentUsers) =>
        currentUsers.map((user) =>
          user.id === editingUser.id ? updatedUser : user
        )
      );

      setEditingUser(null);
      setEditForm({
        username: "",
        email: "",
        password: "",
        role: "",
      });
    } catch {
      setError("Failed to update user.");
    }
  }

  const filteredUsers = users.filter((user) =>
    `${user.username} ${user.email} ${user.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const columns = [
    { header: "Username", accessor: "username" as keyof User },
    { header: "Email", accessor: "email" as keyof User },
    { header: "Role", accessor: "role" as keyof User },
    ...(isAdmin
      ? [
          {
            header: "Actions",
            accessor: "id" as keyof User,
            render: (_value: User[keyof User], user: User) => (
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => {
                    setEditingUser(user);
                    setEditForm({
                      username: user.username,
                      email: user.email,
                      password: "",
                      role: user.role,
                    });
                  }}
                >
                  Edit
                </button>

                <button onClick={() => handleChangeRole(user)}>
                  Change Role
                </button>

                <button onClick={() => setDeleteTarget(user)}>
                  Delete
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  if (loading) {
    return <h2>Loading users...</h2>;
  }

  return (
    <div>
      <h1>Users</h1>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {isAdmin && (
        <form
          onSubmit={handleCreateUser}
          style={{
            display: "flex",
            gap: "10px",
            marginTop: "20px",
            flexWrap: "wrap",
          }}
        >
          <input
            type="text"
            placeholder="Username"
            value={newUser.username}
            onChange={(event) =>
              setNewUser({ ...newUser, username: event.target.value })
            }
            required
          />

          <input
            type="email"
            placeholder="Email"
            value={newUser.email}
            onChange={(event) =>
              setNewUser({ ...newUser, email: event.target.value })
            }
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={newUser.password}
            onChange={(event) =>
              setNewUser({ ...newUser, password: event.target.value })
            }
            required
          />

          <select
            value={newUser.role}
            onChange={(event) =>
              setNewUser({ ...newUser, role: event.target.value })
            }
          >
            <option value="user">user</option>
            <option value="admin">admin</option>
            <option value="engineer">engineer</option>
            <option value="viewer">viewer</option>
          </select>

          <button type="submit">Add User</button>
        </form>
      )}

      {editingUser && (
        <form
          onSubmit={handleSaveEdit}
          style={{
            display: "flex",
            gap: "10px",
            marginTop: "20px",
            flexWrap: "wrap",
            padding: "16px",
            border: "1px solid #ddd",
            borderRadius: "8px",
          }}
        >
          <strong>Edit User</strong>

          <input
            type="text"
            placeholder="Username"
            value={editForm.username}
            onChange={(event) =>
              setEditForm({ ...editForm, username: event.target.value })
            }
            required
          />

          <input
            type="email"
            placeholder="Email"
            value={editForm.email}
            onChange={(event) =>
              setEditForm({ ...editForm, email: event.target.value })
            }
            required
          />

          <input
            type="password"
            placeholder="New password optional"
            value={editForm.password}
            onChange={(event) =>
              setEditForm({ ...editForm, password: event.target.value })
            }
          />

          <select
            value={editForm.role}
            onChange={(event) =>
              setEditForm({ ...editForm, role: event.target.value })
            }
          >
            <option value="admin">admin</option>
            <option value="engineer">engineer</option>
            <option value="viewer">viewer</option>
            <option value="user">user</option>
          </select>

          <button type="submit">Save Changes</button>

          <button type="button" onClick={() => setEditingUser(null)}>
            Cancel
          </button>
        </form>
      )}

      <input
        type="text"
        placeholder="Search users..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        style={{
          padding: "10px",
          width: "100%",
          maxWidth: "320px",
          marginTop: "20px",
        }}
      />

      <DataTable columns={columns} data={filteredUsers} />

      {deleteTarget && (
        <ConfirmModal
          title="Delete User"
          message={`Are you sure you want to delete ${deleteTarget.username}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDeleteUser}
        />
      )}
    </div>
  );
}