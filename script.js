const STORAGE_KEY = 'casaAnimalData';

const state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"tutors":[],"pets":[],"procedures":[]}');

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

function currency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parseCurrency(value) {
  return Number(String(value).replace(/[^0-9,-]/g, '').replace(',', '.')) || 0;
}

function formatCPF(value) {
  return value.replace(/\D/g, '').slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function formatPhone(value) {
  return value.replace(/\D/g, '').slice(0, 11)
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

function showToast(message) {
  const toast = $('#toast');
  toast.querySelector('p').textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function refreshSelects() {
  const tutorSelect = $('#petTutor');
  tutorSelect.innerHTML = '<option value="">Selecione um tutor</option>' + state.tutors
    .map(tutor => `<option value="${tutor.id}">${tutor.name} — ${tutor.cpf}</option>`).join('');

  const petSelect = $('#procedurePet');
  petSelect.innerHTML = '<option value="">Selecione um pet</option>' + state.pets
    .map(pet => {
      const tutor = state.tutors.find(item => item.id === pet.tutorId);
      return `<option value="${pet.id}">${pet.name} — ${pet.species}${tutor ? ` · ${tutor.name}` : ''}</option>`;
    }).join('');
}

function refreshRecords() {
  $('#tutorCount').textContent = state.tutors.length;
  $('#petCount').textContent = state.pets.length;
  $('#tutorBadge').textContent = state.tutors.length;
  $('#petBadge').textContent = state.pets.length;
  $('#procedureBadge').textContent = state.procedures.length;

  $('#tutorRecords').innerHTML = state.tutors.length
    ? state.tutors.slice().reverse().map(tutor => `
      <div class="record-item">
        <div class="record-avatar">${initials(tutor.name)}</div>
        <div class="record-copy"><strong>${tutor.name}</strong><span>${tutor.cpf}</span><span>${tutor.phone}</span></div>
      </div>`).join('')
    : '<p class="empty-record">Nenhum tutor cadastrado.</p>';

  $('#petRecords').innerHTML = state.pets.length
    ? state.pets.slice().reverse().map(pet => {
      const tutor = state.tutors.find(item => item.id === pet.tutorId);
      return `<div class="record-item">
        <div class="record-avatar">${initials(pet.name)}</div>
        <div class="record-copy"><strong>${pet.name}</strong><span>${pet.species} · ${pet.breed}</span><span>Tutor: ${tutor ? tutor.name : 'Não informado'}</span></div>
      </div>`;
    }).join('')
    : '<p class="empty-record">Nenhum pet cadastrado.</p>';

  $('#procedureRecords').innerHTML = state.procedures.length
    ? state.procedures.slice().reverse().map(procedure => {
      const pet = state.pets.find(item => item.id === procedure.petId);
      return `<div class="record-item procedure">
        <div class="record-avatar">${pet ? initials(pet.name) : 'PA'}</div>
        <div class="record-copy"><strong>${pet ? pet.name : 'Pet removido'} · ${formatDate(procedure.date)}</strong><span>${procedure.description}</span></div>
        <div class="record-value">${currency(procedure.value)}</div>
      </div>`;
    }).join('')
    : '<p class="empty-record">Nenhum procedimento registrado.</p>';

  const total = state.procedures.reduce((sum, item) => sum + item.value, 0);
  $('#procedureTotal').textContent = currency(total);
  $('#procedureCount').textContent = `${state.procedures.length} procedimento${state.procedures.length === 1 ? '' : 's'} registrado${state.procedures.length === 1 ? '' : 's'}`;

  const recent = state.procedures.at(-1) || state.pets.at(-1) || state.tutors.at(-1);
  if (recent) {
    const isProcedure = 'description' in recent;
    const isPet = 'species' in recent;
    const name = isProcedure ? (state.pets.find(pet => pet.id === recent.petId)?.name || 'Procedimento') : recent.name;
    const detail = isProcedure
      ? `${recent.description} · ${currency(recent.value)}`
      : isPet
        ? `${recent.species} · ${recent.breed}`
        : `${recent.cpf} · ${recent.phone}`;
    $('#recentTitle').textContent = name;
    $('#recentContent').innerHTML = `<div class="recent-record"><div class="recent-avatar">${initials(name)}</div><div><h4>${name}</h4><p>${detail}</p></div></div>`;
  }
}

$('#tutorCpf').addEventListener('input', e => e.target.value = formatCPF(e.target.value));
$('#tutorPhone').addEventListener('input', e => e.target.value = formatPhone(e.target.value));

$('#procedureValue').addEventListener('input', e => {
  const digits = e.target.value.replace(/\D/g, '');
  if (!digits) { e.target.value = ''; return; }
  const number = Number(digits) / 100;
  e.target.value = number.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
});

$('#tutorForm').addEventListener('submit', event => {
  event.preventDefault();
  const tutor = {
    id: createId(),
    name: $('#tutorName').value.trim(),
    cpf: $('#tutorCpf').value.trim(),
    phone: $('#tutorPhone').value.trim()
  };
  state.tutors.push(tutor);
  save();
  refreshSelects();
  refreshRecords();
  event.target.reset();
  showToast('Tutor cadastrado');
});

$('#petForm').addEventListener('submit', event => {
  event.preventDefault();
  const pet = {
    id: createId(),
    tutorId: $('#petTutor').value,
    name: $('#petName').value.trim(),
    species: $('#petSpecies').value,
    breed: $('#petBreed').value.trim()
  };
  state.pets.push(pet);
  save();
  refreshSelects();
  refreshRecords();
  event.target.reset();
  showToast('Pet cadastrado');
});

$('#procedureForm').addEventListener('submit', event => {
  event.preventDefault();
  const procedure = {
    id: createId(),
    petId: $('#procedurePet').value,
    date: $('#procedureDate').value,
    description: $('#procedureDescription').value.trim(),
    value: parseCurrency($('#procedureValue').value)
  };
  state.procedures.push(procedure);
  save();
  refreshRecords();
  event.target.reset();
  $('#procedureDate').value = new Date().toISOString().split('T')[0];
  showToast('Procedimento registrado');
});

$$('.nav-item').forEach(button => {
  button.addEventListener('click', () => {
    $$('.nav-item').forEach(item => item.classList.remove('active'));
    $$('.view').forEach(view => view.classList.remove('active'));
    button.classList.add('active');
    const view = button.dataset.view;
    $(`#${view}View`).classList.add('active');
    const titles = { cadastros: 'Painel de atendimento', procedimentos: 'Procedimentos veterinários', registros: 'Central de registros' };
    $('#pageTitle').textContent = titles[view];
  });
});

$('#clearData').addEventListener('click', () => {
  if (!confirm('Deseja apagar todos os cadastros registrados?')) return;
  state.tutors = [];
  state.pets = [];
  state.procedures = [];
  save();
  refreshSelects();
  refreshRecords();
  $('#recentTitle').textContent = 'Nenhum registro';
  $('#recentContent').innerHTML = '<span class="empty-ring"></span><p>Cadastre um tutor ou pet para iniciar o prontuário.</p>';
  showToast('Dados limpos');
});

const today = new Date();
$('#currentDate').textContent = today.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
$('#procedureDate').value = today.toISOString().split('T')[0];

refreshSelects();
refreshRecords();
