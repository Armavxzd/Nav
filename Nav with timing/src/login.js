import { MOBILITY_OPTIONS, APPOINTMENT_DEPARTMENTS, savePatientInfo, getSession } from './auth.js';
const $ = (id) => document.getElementById(id);
$('mobility').innerHTML = MOBILITY_OPTIONS.map((m, i) =>
  `<div class="choice"><input type="radio" name="mob" id="mob${i}" value="${m.id}" ${i === 0 ? 'checked' : ''}><label for="mob${i}">${m.short}</label></div>`).join('');
$('dept').innerHTML = APPOINTMENT_DEPARTMENTS.map(d => `<option value="${d.id}">${d.label}</option>`).join('');

const s = getSession();
if (s && !s.emergencyMode) {
  $('name').value = s.name || ''; $('age').value = Number.isFinite(s.age) ? s.age : '';
  $('dept').value = s.department || '';
  document.querySelector(`input[name=visit][value=${s.visitType || 'primary'}]`).checked = true;
  const mob = document.querySelector(`input[name=mob][value=${s.mobility || 'none'}]`); if (mob) mob.checked = true;
  $('referredBy').value = s.referredBy || '';
}
const sync = () => { $('refWrap').hidden = document.querySelector('input[name=visit]:checked').value !== 'secondary'; };
document.querySelectorAll('input[name=visit]').forEach(r => r.addEventListener('change', sync)); sync();

$('sos').addEventListener('click', () => { savePatientInfo({ name: $('name').value, age: $('age').value, emergency: true }); location.href = 'guide.html'; });
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('name').value.trim(), rawAge = $('age').value.trim(), age = Number(rawAge);
  [$('name'), $('age')].forEach(x => x.classList.remove('invalid'));
  if (!name) { $('name').classList.add('invalid'); $('err').textContent = 'Please enter your name.'; return $('name').focus(); }
  if (rawAge === '' || !(age >= 0 && age <= 120)) { $('age').classList.add('invalid'); $('err').textContent = 'Please enter an age between 0 and 120.'; return $('age').focus(); }
  savePatientInfo({ name, age, visitType: document.querySelector('input[name=visit]:checked').value,
    referredBy: $('referredBy').value, mobility: document.querySelector('input[name=mob]:checked').value, department: $('dept').value });
  location.href = 'guide.html';
});
