<template>
  <div class="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-slate-50 flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-md animate-slide-up">
      <!-- Header -->
      <div class="text-center mb-8">
        <div class="inline-flex w-14 h-14 bg-indigo-600 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-indigo-200">
          <svg class="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
        </div>
        <h1 class="text-2xl font-bold text-slate-800">Create your account</h1>
        <p class="text-slate-500 text-sm mt-1">Get started with LeaveFlow</p>
      </div>

      <!-- Card -->
      <div class="card p-8">
        <!-- Error -->
        <div v-if="error" class="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-sm">
          <svg class="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
          </svg>
          {{ error }}
        </div>

        <div class="space-y-4">
          <!-- Role Toggle -->
          <div>
            <label class="label">I am a...</label>
            <div class="grid grid-cols-2 gap-2">
              <button v-for="r in roles" :key="r.value"
                @click="form.role = r.value"
                :class="[
                  'p-3 rounded-lg border-2 text-sm font-medium transition-all duration-150 text-left',
                  form.role === r.value
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                ]">
                <span class="text-lg mr-1.5">{{ r.emoji }}</span>
                {{ r.label }}
              </button>
            </div>
          </div>

          <div>
            <label class="label">Full name</label>
            <input v-model="form.name" type="text" class="input" placeholder="Jane Smith" />
          </div>

          <div>
            <label class="label">Email address</label>
            <input v-model="form.email" type="email" class="input" placeholder="you@company.com" />
          </div>

          <div>
            <label class="label">Department <span class="text-slate-400 font-normal">(optional)</span></label>
            <input v-model="form.department" type="text" class="input" placeholder="e.g. Engineering" />
          </div>

          <div>
            <label class="label">Password</label>
            <input v-model="form.password" type="password" class="input" placeholder="Min. 6 characters" />
          </div>

          <button @click="handleSignup" :disabled="loading"
            class="btn-primary w-full mt-2 h-10">
            <svg v-if="loading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            {{ loading ? 'Creating account...' : 'Create account' }}
          </button>
        </div>

        <p class="text-center text-sm text-slate-500 mt-6">
          Already have an account?
          <RouterLink to="/login" class="text-indigo-600 hover:text-indigo-700 font-medium">Sign in</RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../store/auth'

const auth = useAuthStore()
const router = useRouter()

const roles = [
  { value: 'employee', label: 'Employee', emoji: '👤' },
  { value: 'employer', label: 'Employer', emoji: '🏢' },
]

const form = reactive({ name: '', email: '', password: '', role: 'employee', department: '' })
const error = ref('')
const loading = ref(false)

const handleSignup = async () => {
  error.value = ''
  if (!form.name.trim()) return (error.value = 'Name is required.')
  if (!form.email.trim()) return (error.value = 'Email is required.')
  if (!form.password || form.password.length < 6) return (error.value = 'Password must be at least 6 characters.')

  loading.value = true
  try {
    await auth.signup(form)
    router.push(auth.isEmployee ? '/employee' : '/employer')
  } catch (err) {
    error.value = err.response?.data?.message
      || err.response?.data?.errors?.[0]?.msg
      || 'Signup failed. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
