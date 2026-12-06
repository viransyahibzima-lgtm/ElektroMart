import { createClient } from '@/lib/supabase/server'
import { Users } from 'lucide-react'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminCard from '@/components/admin/AdminCard'
import AdminEmptyState from '@/components/admin/AdminEmptyState'
import DeleteUserButton from '@/components/admin/DeleteUserButton'
import EditUserNameButton from '@/components/admin/EditUserNameButton'
import ResetUserPasswordButton from '@/components/admin/ResetUserPasswordButton'
import type { Profile } from '@/types/database'

export default async function AdminUsersPage() {
  const supabase = createClient()
  const { data: { user: currentUser } } = await supabase.auth.getUser()
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  const users = (data ?? []) as Profile[]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      <AdminPageHeader
        title="Kelola Pengguna"
        description={`${users.length} pengguna terdaftar`}
      />

      <AdminCard bodyClassName="p-0">
        {users.length === 0 ? (
          <AdminEmptyState
            title="Belum ada pengguna"
            description="Pengguna yang mendaftar akan muncul di sini."
            icon={<Users className="w-7 h-7" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-border">
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Pengguna</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium hidden sm:table-cell">Telepon</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Role</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium hidden md:table-cell">Bergabung</th>
                  <th className="text-right px-5 py-3 text-gray-500 text-sm font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {users.map(user => (
                  <tr key={user.id} className="hover:bg-surface-hover transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-brand/10 text-brand font-bold text-sm flex items-center justify-center flex-shrink-0">
                          {(user.full_name ?? user.id).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-gray-900 text-sm font-medium truncate">
                            {user.full_name ?? 'Tanpa nama'}
                          </p>
                          <p className="text-gray-500 text-xs">#{user.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 hidden sm:table-cell">
                      <span className="text-gray-700 text-sm">{user.phone ?? '-'}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`badge text-xs ${user.role === 'admin' ? 'bg-brand/10 text-brand' : 'bg-gray-100 text-gray-600'}`}>
                        {user.role === 'admin' ? 'Admin' : 'Pelanggan'}
                      </span>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <span className="text-gray-500 text-sm">
                        {new Date(user.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric', month: 'short', year: 'numeric',
                        })}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {user.id === currentUser?.id ? (
                        <span className="text-xs text-gray-400">Akun Anda</span>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <EditUserNameButton id={user.id} currentName={user.full_name} />
                          <ResetUserPasswordButton id={user.id} name={user.full_name ?? 'Tanpa nama'} />
                          <DeleteUserButton id={user.id} name={user.full_name ?? 'Tanpa nama'} />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  )
}
