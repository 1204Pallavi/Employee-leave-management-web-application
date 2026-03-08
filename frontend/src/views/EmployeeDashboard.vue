<template>
  <div class="min-h-screen bg-slate-50">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      <!-- Page Header -->
      <div class="mb-8">
        <h1 class="text-2xl font-bold text-slate-800">My Leave Requests</h1>
        <p class="text-slate-500 text-sm mt-1">Manage your leave applications and track their status</p>
      </div>

      <!-- Stats Row -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div v-for="s in stats" :key="s.label" class="card p-4">
          <p class="text-xs font-medium text-slate-500 uppercase tracking-wide">{{ s.label }}</p>
          <p class="text-2xl font-bold mt-1" :class="s.color">{{ s.value }}</p>
        </div>
      </div>

      <div class="grid lg:grid-cols-3 gap-6">
        <!-- Apply Form -->
        <div class="lg:col-span-1">
          <div class="card p-6 sticky top-24">
            <h2 class="font-semibold text-slate-800 mb-5 flex items-center gap-2">
              <svg class="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              Apply for Leave
            </h2>

            <div v-if="formSuccess" class="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm flex items-center gap-2">
              <svg class="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
              </svg>
              Leave application submitted!
            </div>

            <div v-if="formError" class="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {{ formError }}
            </div>

            <div class="space-y-4">
              <div>
                <label class="label">Leave Type</label>
                <select v-model="leaveForm.leaveType" class="input">
                  <option value="" disabled>Select type...</option>
                  <option v-for="t in leaveTypes" :key="t.value" :value="t.value">{{ t.label }}</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="label">Start Date</label>
                  <input v-model="leaveForm.startDate" type="date" class="input" :min="today" />
                </div>
                <div>
                  <label class="label">End Date</label>
                  <input v-model="leaveForm.endDate" type="date" class="input" :min="leaveForm.startDate || today" />
                </div>
              </div>

              <div v-if="leaveForm.startDate && leaveForm.endDate" class="text-xs text-indigo-600 font-medium bg-indigo-50 rounded-md px-2 py-1">
                📅 {{ calcDays }} day{{ calcDays !== 1 ? 's' : '' }}
              </div>

              <div>
                <label class="label">Reason</label>
                <textarea v-model="leaveForm.reason" class="input resize-none" rows="3"
                  placeholder="Briefly describe your reason... (min 10 chars)" />
                <p class="text-xs text-slate-400 mt-1">{{ leaveForm.reason.length }}/500</p>
              </div>

              <button @click="applyLeave" :disabled="applying" class="btn-primary w-full h-10">
                <svg v-if="applying" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                {{ applying ? 'Submitting...' : 'Submit Request' }}
              </button>
            </div>
          </div>
        </div>

        <!-- Leave List -->
        <div class="lg:col-span-2">
          <!-- Filter Tabs -->
          <div class="flex items-center gap-1 mb-5 bg-white border border-slate-200 rounded-lg p-1 w-fit">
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

          <!-- Loading -->
          <div v-if="loading" class="flex items-center justify-center py-16">
            <svg class="animate-spin h-8 w-8 text-indigo-400" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          </div>

          <!-- Empty State -->
          <div v-else-if="leaves.length === 0" class="card p-12 text-center">
            <div class="text-4xl mb-3">📋</div>
            <p class="font-medium text-slate-700">No leave requests found</p>
            <p class="text-slate-500 text-sm mt-1">Apply for leave using the form on the left</p>
          </div>

          <!-- Leave Cards -->
          <div v-else class="space-y-3">
            <div v-for="leave in leaves" :key="leave._id"
              class="card p-5 hover:shadow-md transition-shadow duration-200 animate-fade-in">
              <div class="flex items-start justify-between gap-3">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-semibold text-slate-800 capitalize">{{ leave.leaveType }} Leave</span>
                    <span :class="statusBadge(leave.status)">{{ capitalize(leave.status) }}</span>
                  </div>
                  <p class="text-sm text-slate-500 mt-1">
                    {{ formatDate(leave.startDate) }} → {{ formatDate(leave.endDate) }}
                    <span class="ml-1 text-indigo-600 font-medium">({{ leave.totalDays }} day{{ leave.totalDays !== 1 ? 's' : '' }})</span>
                  </p>
                  <p class="text-sm text-slate-600 mt-2 line-clamp-2">{{ leave.reason }}</p>
                  <div v-if="leave.reviewNote" class="mt-2 text-xs text-slate-500 bg-slate-50 rounded px-2 py-1">
                    <span class="font-medium">Review note:</span> {{ leave.reviewNote }}
                  </div>
                </div>
                <div class="flex flex-col items-end gap-2 shrink-0">
                  <p class="text-xs text-slate-400">{{ timeAgo(leave.createdAt) }}</p>
                  <button v-if="leave.status === 'pending'"
                    @click="cancelLeave(leave._id)"
                    class="btn-danger text-xs px-2.5 py-1">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import api from '../api'

const leaves = ref([])
const loading = ref(false)
const applying = ref(false)
const activeFilter = ref('all')
const formError = ref('')
const formSuccess = ref(false)

const leaveForm = reactive({
  leaveType: '',
  startDate: '',
  endDate: '',
  reason: '',
})

const today = computed(() => new Date().toISOString().split('T')[0])

const calcDays = computed(() => {
  if (!leaveForm.startDate || !leaveForm.endDate) return 0
  const diff = new Date(leaveForm.endDate) - new Date(leaveForm.startDate)
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1)
})

const leaveTypes = [
  { value: 'sick', label: '🤒 Sick Leave' },
  { value: 'casual', label: '🌴 Casual Leave' },
  { value: 'annual', label: '🎯 Annual Leave' },
  { value: 'maternity', label: '👶 Maternity Leave' },
  { value: 'paternity', label: '👨‍👧 Paternity Leave' },
  { value: 'unpaid', label: '💼 Unpaid Leave' },
]

const filters = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

const stats = computed(() => [
  { label: 'Total', value: leaves.value.length, color: 'text-slate-800' },
  { label: 'Pending', value: leaves.value.filter(l => l.status === 'pending').length, color: 'text-amber-600' },
  { label: 'Approved', value: leaves.value.filter(l => l.status === 'approved').length, color: 'text-emerald-600' },
  { label: 'Rejected', value: leaves.value.filter(l => l.status === 'rejected').length, color: 'text-red-500' },
])

const fetchLeaves = async () => {
  loading.value = true
  try {
    const params = activeFilter.value !== 'all' ? { status: activeFilter.value } : {}
    const { data } = await api.get('/leaves/my', { params })
    leaves.value = data.leaves
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const applyLeave = async () => {
  formError.value = ''
  formSuccess.value = false

  if (!leaveForm.leaveType) return (formError.value = 'Please select a leave type.')
  if (!leaveForm.startDate) return (formError.value = 'Start date is required.')
  if (!leaveForm.endDate) return (formError.value = 'End date is required.')
  if (leaveForm.endDate < leaveForm.startDate) return (formError.value = 'End date must be after start date.')
  if (!leaveForm.reason.trim() || leaveForm.reason.length < 10) return (formError.value = 'Reason must be at least 10 characters.')

  applying.value = true
  try {
    await api.post('/leaves', leaveForm)
    formSuccess.value = true
    leaveForm.leaveType = ''
    leaveForm.startDate = ''
    leaveForm.endDate = ''
    leaveForm.reason = ''
    await fetchLeaves()
    setTimeout(() => (formSuccess.value = false), 4000)
  } catch (err) {
    formError.value = err.response?.data?.message
      || err.response?.data?.errors?.[0]?.msg
      || 'Failed to submit leave request.'
  } finally {
    applying.value = false
  }
}

const cancelLeave = async (id) => {
  if (!confirm('Cancel this leave request?')) return
  try {
    await api.delete(`/leaves/${id}`)
    await fetchLeaves()
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to cancel leave.')
  }
}

const statusBadge = (status) => {
  const map = { pending: 'badge-pending', approved: 'badge-approved', rejected: 'badge-rejected' }
  return map[status] || 'badge'
}

const capitalize = (s) => s ? s[0].toUpperCase() + s.slice(1) : ''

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
