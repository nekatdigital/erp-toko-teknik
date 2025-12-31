// User Management Page (Admin/Owner only)

import { useEffect, useState } from 'react';
import { UserProfile, UserRole } from '../../types';
import { getAllUsers, updateUserRole, deactivateUser, activateUser } from '../../services/user.service';
import { getRoleDisplayName } from '../../utils/auth.utils';
import { useAuth } from '../../contexts/AuthContext';
import { logActivity } from '../../services/activity.service';

export function UserManagementPage() {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { user: currentUser } = useAuth();

    useEffect(() => {
        loadUsers();
    }, []);

    async function loadUsers() {
        try {
            setLoading(true);
            const data = await getAllUsers();
            setUsers(data);
        } catch (err) {
            console.error('Error loading users:', err);
            setError('Failed to load users');
        } finally {
            setLoading(false);
        }
    }

    async function handleRoleChange(userId: string, newRole: UserRole, oldRole: UserRole) {
        if (!confirm(`Ubah role user menjadi ${getRoleDisplayName(newRole)}?`)) {
            return;
        }

        try {
            await updateUserRole(userId, newRole);
            await logActivity({
                action: 'UPDATE_USER_ROLE',
                resourceType: 'USER',
                resourceId: userId,
                oldValues: { role: oldRole },
                newValues: { role: newRole },
            });
            await loadUsers();
        } catch (err) {
            console.error('Error updating role:', err);
            alert('Gagal mengubah role user');
        }
    }

    async function handleToggleActive(user: UserProfile) {
        const action = user.is_active ? 'deactivate' : 'activate';
        if (!confirm(`${action === 'deactivate' ? 'Nonaktifkan' : 'Aktifkan'} user ${user.full_name}?`)) {
            return;
        }

        try {
            if (user.is_active) {
                await deactivateUser(user.id);
            } else {
                await activateUser(user.id);
            }

            await logActivity({
                action: user.is_active ? 'DEACTIVATE_USER' : 'ACTIVATE_USER',
                resourceType: 'USER',
                resourceId: user.id,
            });

            await loadUsers();
        } catch (err) {
            console.error('Error toggling user status:', err);
            alert('Gagal mengubah status user');
        }
    }

    if (loading) {
        return <div className="page-loading">Loading users...</div>;
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>👥 User Management</h1>
                <p className="text-muted">Kelola pengguna dan role akses</p>
            </div>

            {error && (
                <div className="alert alert-error">
                    {error}
                </div>
            )}

            <div className="card">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Nama</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Terdaftar</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user.id}>
                                <td>
                                    <strong>{user.full_name}</strong>
                                    {user.id === currentUser?.id && (
                                        <span style={{
                                            marginLeft: '0.5rem',
                                            fontSize: '0.8rem',
                                            color: '#667eea',
                                            fontWeight: 600
                                        }}>
                                            (You)
                                        </span>
                                    )}
                                </td>
                                <td>{user.id}</td>
                                <td>{user.phone || '-'}</td>
                                <td>
                                    <select
                                        value={user.role}
                                        onChange={(e) => handleRoleChange(
                                            user.id,
                                            e.target.value as UserRole,
                                            user.role
                                        )}
                                        disabled={user.id === currentUser?.id}
                                        style={{
                                            padding: '0.5rem',
                                            borderRadius: '6px',
                                            border: '1px solid #e2e8f0',
                                        }}
                                    >
                                        <option value="kasir">Kasir</option>
                                        <option value="admin">Admin</option>
                                        <option value="owner">Owner</option>
                                    </select>
                                </td>
                                <td>
                                    <span className={`badge ${user.is_active ? 'badge-success' : 'badge-danger'}`}>
                                        {user.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td>{new Date(user.created_at).toLocaleDateString('id-ID')}</td>
                                <td>
                                    {user.id !== currentUser?.id && (
                                        <button
                                            onClick={() => handleToggleActive(user)}
                                            className={`btn ${user.is_active ? 'btn-danger' : 'btn-success'}`}
                                            style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}
                                        >
                                            {user.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {users.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '3rem', color: '#718096' }}>
                        Tidak ada user
                    </div>
                )}
            </div>

            <div className="card" style={{ marginTop: '2rem' }}>
                <h3>📋 Informasi Role</h3>
                <ul style={{ lineHeight: '1.8' }}>
                    <li><strong>Owner:</strong> Akses penuh ke semua fitur termasuk user management</li>
                    <li><strong>Admin:</strong> Akses ke semua fitur kecuali user management</li>
                    <li><strong>Kasir:</strong> Akses terbatas pada POS dan inventory (read-only)</li>
                </ul>
            </div>
        </div>
    );
}
