<template>
  <div class="min-h-screen bg-slate-50">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      <!-- Page Header -->
      <div class="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-800">Leave Requests</h1>
          <p class="text-slate-500 text-sm mt-1">Review and manage employee leave applications</p>
        </div>
        <div class="text-sm text-slate-500">
          <span class="font-semibold text-slate-700">{{ pendingCount }}</span> pending review
        </div>
      </div>

      <!-- Stats Row -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div v-for="s in stats" :key="s.label" class="card p-4">
          <p class="text-xs font-medium text-slate-500 uppercase tracking-wide">{{ s.label }}</p>
          <p class="text-2xl font-bold mt-1" :class="s.color">{{ s.value }}</p>
        </div>
      </div>

      <!-- Filter + Search -->
      <div class="flex flex-col sm:flex-row gap-3 mb-6">
        <div class="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
          <button v-for="f in filters" :key="f.value"
            @click="activeFilter = f.value; fetchLeaves()"
            :class="[
              'px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-150',
              activeFilter === f.value
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            ]">
            {{ f.label }}
          </button>
        </div>

        <div class="relative flex-1 max-w-xs">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input v-model="searchQuery" type="text" placeholder="Search by name or dept..."
            class="input pl-9 text-sm" />
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="flex items-center justify-center py-16">
        <svg class="animate-spin h-8 w-8 text-indigo-400" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredLeaves.length === 0" class="card p-16 text-center">
        <div class="text-5xl mb-4">📭</div>
        <p class="font-semibold text-slate-700 text-lg">No requests found</p>
        <p class="text-slate-500 text-sm mt-1">All leave requests will appear here</p>
      </div>

      <!-- Leaves Table -->
      <div v-else class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50">
                <th class="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-5 py-3">Employee</th>
                <th class="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">Type</th>
                <th class="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">Duration</th>
                <th class="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">Reason</th>
                <th class="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">Status</th>
                <th class="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">Applied</th>
                <th class="text-right text-xs font-semibold text-slate-500 uppercase tracking-wide px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="leave in filteredLeaves" :key="leave._id"
                class="hover:bg-slate-50 transition-colors duration-100 animate-fade-in">
                <td class="px-5 py-4">
                  <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                      <span class="text-indigo-700 text-xs font-bold">{{ initials(leave.employee?.name) }}</span>
                    </div>
                    <div>
                      <p class="font-medium text-slate-800">{{ leave.employee?.name }}</p>
                      <p class="text-xs text-slate-400">{{ leave.employee?.department || leave.employee?.email }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-4 py-4">
                  <span class="capitalize text-slate-700">{{ leave.leaveType }}</span>
                </td>
                <td class="px-4 py-4">
                  <p class="text-slate-700">{{ formatDate(leave.startDate) }}</p>
                  <p class="text-xs text-slate-400">{{ leave.totalDays }} day{{ leave.totalDays !== 1 ? 's' : '' }}</p>
                </td>
                <td class="px-4 py-4 max-w-[180px]">
                  <p class="text-slate-600 text-xs line-clamp-2">{{ leave.reason }}</p>
                </td>
                <td class="px-4 py-4">
                  <span :class="statusBadge(leave.status)">{{ capitalize(leave.status) }}</span>
                </td>
                <td class="px-4 py-4 text-xs text-slate-400">{{ timeAgo(leave.createdAt) }}</td>
                <td class="px-5 py-4">
                  <div class="flex items-center justify-end gap-2">
                    <template v-if="leave.status === 'pending'">
                      <button @click="openReview(leave, 'approved')"
                        :disabled="processingId === leave._id"
                        class="btn-success text-xs px-3 py-1.5">
                        ✓ Approve
                      </button>
                      <button @click="openReview(leave, 'rejected')"
                        :disabled="processingId === leave._id"
                        class="btn-danger text-xs px-3 py-1.5">
                        ✗ Reject
                      </button>
                    </template>
                    <span v-else class="text-xs text-slate-400 italic">
                      {{ leave.reviewedBy ? `by ${leave.reviewedBy.name}` : 'Reviewed' }}
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Review Modal -->
    <Transition name="modal">
      <div v-if="modal.show" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="closeModal" />
        <div class="relative card p-6 w-full max-w-md animate-slide-up shadow-2xl">
          <h3 class="font-bold text-slate-800 text-lg mb-1">
            {{ modal.action === 'approved' ? '✅ Approve' : '❌ Reject' }} Leave Request
          </h3>
          <p class="text-sm text-slate-500 mb-4">
            For <span class="font-medium text-slate-700">{{ modal.leave?.employee?.name }}</span>
            — {{ modal.leave?.leaveType }} leave ({{ modal.leave?.totalDays }} days)
          </p>

          <div>
            <label class="label">Review Note <span class="text-slate-400 font-normal">(optional)</span></label>
            <textarea v-model="modal.note" class="input resize-none" rows="3"
              :placeholder="modal.action === 'approved' ? 'e.g. Approved. Enjoy your leave!' : 'e.g. Please reschedule due to project deadline.'" />
          </div>

          <div class="flex gap-3 mt-5">
            <button @click="submitReview"
              :disabled="processingId"
              :class="modal.action === 'approved' ? 'btn-success flex-1' : 'btn-danger flex-1'">
              <svg v-if="processingId" class="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Confirm {{ capitalize(modal.action) }}
            </button>
            <button @click="closeModal" class="btn-secondary flex-1">Cancel</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import api from '../api'

const leaves = ref([])
const loading = ref(false)
const processingId = ref(null)
const activeFilter = ref('all')
const searchQuery = ref('')

const modal = reactive({ show: false, leave: null, action: '', note: '' })

const filters = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

const pendingCount = computed(() => leaves.value.filter(l => l.status === 'pending').length)

const stats = computed(() => [
  { label: 'Total', value: leaves.value.length, color: 'text-slate-800' },
  { label: 'Pending', value: leaves.value.filter(l => l.status === 'pending').length, color: 'text-amber-600' },
  { label: 'Approved', value: leaves.value.filter(l => l.status === 'approved').length, color: 'text-emerald-600' },
  { label: 'Rejected', value: leaves.value.filter(l => l.status === 'rejected').length, color: 'text-red-500' },
])

const filteredLeaves = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return leaves.value.filter(l =>
    !q ||
    l.employee?.name?.toLowerCase().includes(q) ||
    l.employee?.department?.toLowerCase().includes(q) ||
    l.employee?.email?.toLowerCase().includes(q)
  )
})

const fetchLeaves = async () => {
  loading.value = true
  try {
    const params = activeFilter.value !== 'all' ? { status: activeFilter.value } : {}
    const { data } = await api.get('/leaves', { params })
    leaves.value = data.leaves
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const openReview = (leave, action) => {
  modal.leave = leave
  modal.action = action
  modal.note = ''
  modal.show = true
}

const closeModal = () => { modal.show = false }

const submitReview = async () => {
  processingId.value = modal.leave._id
  try {
    await api.patch(`/leaves/${modal.leave._id}/status`, {
      status: modal.action,
      reviewNote: modal.note,
    })
    closeModal()
    await fetchLeaves()
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to update leave status.')
  } finally {
    processingId.value = null
  }
}

const statusBadge = (s) => {
  const map = { pending: 'badge-pending', approved: 'badge-approved', rejected: 'badge-rejected' }
  return map[s] || 'badge'
}

const capitalize = (s) => s ? s[0].toUpperCase() + s.slice(1) : ''
const initials = (name) => name ? name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() : '?'
const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const timeAgo = (d) => {
  const diff = (Date.now() - new Date(d)) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

onMounted(fetchLeaves)
</script>

<style scoped>
.modal-enter-active, .modal-leave-active { transition: opacity 0.2s; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>
