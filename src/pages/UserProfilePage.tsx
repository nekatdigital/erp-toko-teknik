// User Profile Page

import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile, updatePassword } from '../services/auth.service';
import { getRoleDisplayName } from '../utils/auth.utils';

export function UserProfilePage() {
    const { user, refreshUser } = useAuth();
    const [editing, setEditing] = useState(false);
    const [fullName, setFullName] = useState(user?.profile?.full_name || '');
    const [phone, setPhone] = useState(user?.profile?.phone || '');
    const [saving, setSaving] = useState(false);

    const [changingPassword, setChangingPassword] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');

    async function handleSaveProfile(e: React.FormEvent) {
        e.preventDefault();
        if (!user) return;

        setSaving(true);
        try {
            await updateProfile(user.id, { full_name: fullName, phone });
            await refreshUser();
            setEditing(false);
            alert('Profil berhasil diperbarui');
        } catch (err) {
            console.error('Error updating profile:', err);
            alert('Gagal memperbarui profil');
        } finally {
            setSaving(false);
        }
    }

    async function handleChangePassword(e: React.FormEvent) {
        e.preventDefault();
        setPasswordError('');

        if (newPassword.length < 6) {
            setPasswordError('Password minimal 6 karakter');
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError('Password tidak cocok');
            return;
        }

        setSaving(true);
        try {
            await updatePassword(newPassword);
            setChangingPassword(false);
            setNewPassword('');
            setConfirmPassword('');
            alert('Password berhasil diubah');
        } catch (err) {
            console.error('Error changing password:', err);
            setPasswordError('Gagal mengubah password');
        } finally {
            setSaving(false);
        }
    }

    if (!user) {
        return <div>Loading...</div>;
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>👤 Profil Saya</h1>
                <p className="text-muted">Kelola informasi akun Anda</p>
            </div>

            <div className="card">
                <h2>Informasi Akun</h2>

                {!editing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <strong>Nama Lengkap:</strong>
                            <div style={{ marginTop: '0.25rem' }}>{user.profile?.full_name}</div>
                        </div>
                        <div>
                            <strong>Email:</strong>
                            <div style={{ marginTop: '0.25rem' }}>{user.email}</div>
                        </div>
                        <div>
                            <strong>Phone:</strong>
                            <div style={{ marginTop: '0.25rem' }}>{user.profile?.phone || '-'}</div>
                        </div>
                        <div>
                            <strong>Role:</strong>
                            <div style={{ marginTop: '0.25rem' }}>
                                <span className="badge badge-primary">
                                    {user.profile ? getRoleDisplayName(user.profile.role) : '-'}
                                </span>
                            </div>
                        </div>
                        <div>
                            <strong>Status:</strong>
                            <div style={{ marginTop: '0.25rem' }}>
                                <span className={`badge ${user.profile?.is_active ? 'badge-success' : 'badge-danger'}`}>
                                    {user.profile?.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                        </div>

                        <button
                            onClick={() => {
                                setFullName(user.profile?.full_name || '');
                                setPhone(user.profile?.phone || '');
                                setEditing(true);
                            }}
                            className="btn btn-primary"
                            style={{ marginTop: '1rem', alignSelf: 'flex-start' }}
                        >
                            Edit Profil
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <label htmlFor="fullName"><strong>Nama Lengkap:</strong></label>
                            <input
                                id="fullName"
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                required
                                style={{ width: '100%', marginTop: '0.5rem' }}
                            />
                        </div>
                        <div>
                            <label htmlFor="phone"><strong>Phone:</strong></label>
                            <input
                                id="phone"
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                style={{ width: '100%', marginTop: '0.5rem' }}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                {saving ? 'Menyimpan...' : 'Simpan'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setEditing(false)}
                                className="btn btn-secondary"
                                disabled={saving}
                            >
                                Batal
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <div className="card" style={{ marginTop: '2rem' }}>
                <h2>Ubah Password</h2>

                {!changingPassword ? (
                    <button
                        onClick={() => setChangingPassword(true)}
                        className="btn btn-secondary"
                    >
                        Ubah Password
                    </button>
                ) : (
                    <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {passwordError && (
                            <div className="alert alert-error">{passwordError}</div>
                        )}

                        <div>
                            <label htmlFor="newPassword"><strong>Password Baru:</strong></label>
                            <input
                                id="newPassword"
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                                minLength={6}
                                style={{ width: '100%', marginTop: '0.5rem' }}
                            />
                        </div>
                        <div>
                            <label htmlFor="confirmPassword"><strong>Konfirmasi Password:</strong></label>
                            <input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                minLength={6}
                                style={{ width: '100%', marginTop: '0.5rem' }}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                {saving ? 'Menyimpan...' : 'Ubah Password'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setChangingPassword(false);
                                    setNewPassword('');
                                    setConfirmPassword('');
                                    setPasswordError('');
                                }}
                                className="btn btn-secondary"
                                disabled={saving}
                            >
                                Batal
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
