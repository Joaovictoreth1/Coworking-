<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminBookingDateTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_booking_filters_use_the_schedule_calendar_day(): void
    {
        config(['coworking.timezone' => 'America/Sao_Paulo']);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        Booking::factory()->create([
            'start_time' => '2030-06-10 01:00:00',
            'end_time' => '2030-06-10 02:00:00',
        ]);
        $startOfLocalDay = Booking::factory()->create([
            'start_time' => '2030-06-10 03:00:00',
            'end_time' => '2030-06-10 04:00:00',
        ]);
        $endOfLocalDay = Booking::factory()->create([
            'start_time' => '2030-06-11 01:00:00',
            'end_time' => '2030-06-11 02:59:59',
        ]);
        Booking::factory()->create([
            'start_time' => '2030-06-11 02:00:00',
            'end_time' => '2030-06-11 03:00:00',
        ]);

        $this->withToken($admin->createApiToken('test'))
            ->getJson('/api/admin/bookings?from_date=2030-06-10&to_date=2030-06-10&sort=start_asc')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $startOfLocalDay->id)
            ->assertJsonPath('data.1.id', $endOfLocalDay->id);
    }
}
