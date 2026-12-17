from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.appointments.routes import cancel_appointment
from app.models.all_models import AppointmentStatus, UserRole


class FakeResult:
    def __init__(self, value):
        self.value = value

    def scalars(self):
        return self

    def first(self):
        return self.value

    def all(self):
        return self.value if isinstance(self.value, list) else []


class FakeSession:
    def __init__(self, appointment):
        self.appointment = appointment
        self.committed = False
        self._calls = 0

    def add(self, _obj):
        pass

    async def flush(self):
        pass

    async def execute(self, _statement):
        self._calls += 1
        if self._calls == 1:
            return FakeResult(self.appointment)
        return FakeResult([])

    async def commit(self):
        self.committed = True


def build_appointment(status=AppointmentStatus.CONFIRMED):
    return SimpleNamespace(
        id='appointment-1',
        appointment_date='2026-12-20',
        start_time='10:00',
        end_time='10:30',
        consultation_mode='video',
        reschedule_count=0,
        patient=SimpleNamespace(
            user_id='patient-1',
            user=SimpleNamespace(full_name='Alex Rivera', email='pat@test.com', phone_number='+15550100199'),
        ),
        doctor=SimpleNamespace(
            user_id='doctor-1',
            user=SimpleNamespace(full_name='Dr. Sarah Jenkins', email='doc@test.com', phone_number='+15550100101'),
        ),
        status=status,
    )


@pytest.mark.asyncio
async def test_patient_can_cancel_own_confirmed_appointment():
    appointment = build_appointment()
    session = FakeSession(appointment)

    result = await cancel_appointment(
        'appointment-1',
        current_user=SimpleNamespace(id='patient-1', role=UserRole.PATIENT),
        db=session,
    )

    assert result == {'message': 'Appointment successfully cancelled'}
    assert appointment.status == AppointmentStatus.CANCELLED
    assert session.committed


@pytest.mark.asyncio
async def test_patient_cannot_cancel_another_patients_appointment():
    appointment = build_appointment()
    session = FakeSession(appointment)

    with pytest.raises(HTTPException) as error:
        await cancel_appointment(
            'appointment-1',
            current_user=SimpleNamespace(id='patient-2', role=UserRole.PATIENT),
            db=session,
        )

    assert error.value.status_code == 403
    assert appointment.status == AppointmentStatus.CONFIRMED
    assert not session.committed


@pytest.mark.asyncio
async def test_in_progress_appointment_cannot_be_cancelled():
    appointment = build_appointment(AppointmentStatus.IN_PROGRESS)
    session = FakeSession(appointment)

    with pytest.raises(HTTPException) as error:
        await cancel_appointment(
            'appointment-1',
            current_user=SimpleNamespace(id='patient-1', role=UserRole.PATIENT),
            db=session,
        )

    assert error.value.status_code == 409
    assert appointment.status == AppointmentStatus.IN_PROGRESS
    assert not session.committed
