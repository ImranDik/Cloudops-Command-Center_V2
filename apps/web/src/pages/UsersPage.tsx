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
import {
  PASSWORD_MIN_LENGTH,
  passwordPolicySummary,
  validatePassword,
} from "../utils/passwordPolicy";
import { isAdministrator } from "../utils/roles";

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
  const isAdmin = isAdministrator(currentUser?.role);

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");
      setUsers(await getUsers());
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to load users."
      );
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
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to delete user."
      );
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
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to update user role."
      );
    }
  }

  async function handleCreateUser(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    const passwordError = validatePassword(
      newUser.password,
      newUser.username.trim(),
      newUser.email.trim()
    );
    if (passwordError) {
      setError(passwordError);
      return;
    }

    try {
      const createdUser = await createUser(newUser);
      setUsers((currentUsers) => [...currentUsers, createdUser]);
      setNewUser({
        username: "",
        email: "",
        password: "",
        role: "user",
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to create user."
      );
    }
  }

  async function handleSaveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editingUser) return;

    if (editForm.password) {
      const passwordError = validatePassword(
        editForm.password,
        editForm.username.trim(),
        editForm.email.trim()
      );
      if (passwordError) {
        setError(passwordError);
        return;
      }
    }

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

      if (editForm.password) {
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
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to update user."
      );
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
                <button onClick={() => setDeleteTarget(user)}>Delete</button>
              </div>
            ),
          },
        ]
      : []),
  ];

  if (loading) return <h2>Loading users...</h2>;

  const passwordInputProps = {
    minLength: PASSWORD_MIN_LENGTH,
    autoComplete: "new-password",
  };

  return (
    <div>
      <h1>Users</h1>
      {error && <p role="alert" style={{ color: "#ef4444" }}>{error}</p>}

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
            aria-describedby="admin-password-requirements"
            {...passwordInputProps}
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
          <small
            id="admin-password-requirements"
            style={{ flexBasis: "100%", color: "#94a3b8" }}
          >
            Password requirement: {passwordPolicySummary}
          </small>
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
            border: "1px solid #334155",
            borderRadius: "8px",
          }}
        >
          <strong style={{ flexBasis: "100%" }}>Edit User</strong>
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
            placeholder="New password (optional)"
            value={editForm.password}
            onChange={(event) =>
              setEditForm({ ...editForm, password: event.target.value })
            }
            aria-describedby="edit-password-requirements"
            {...passwordInputProps}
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
          <small
            id="edit-password-requirements"
            style={{ flexBasis: "100%", color: "#94a3b8" }}
          >
            Leave blank to keep the current password. New passwords: {passwordPolicySummary}
          </small>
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
