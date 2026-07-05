param(
  [string]$OutputDir = (Join-Path $PSScriptRoot "..\logs")
)

$ErrorActionPreference = "Stop"

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$resolvedOutputDir = [System.IO.Path]::GetFullPath($OutputDir)
New-Item -ItemType Directory -Force -Path $resolvedOutputDir | Out-Null

$logPath = Join-Path $resolvedOutputDir "booking-flow-test-$timestamp.log"
$jsonPath = Join-Path $resolvedOutputDir "booking-flow-test-$timestamp.json"

$results = New-Object System.Collections.Generic.List[object]

$bookingBase = "http://localhost:3005/api"
$paymentBase = "http://localhost:3002/api"
$statsBase = "http://localhost:3006"
$sessionBase = "http://localhost:3007"
$offerBase = "http://localhost:5003/api"
$stationSvcBase = "http://localhost:5002/api"

function Write-Log {
  param(
    [string]$Message
  )

  $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Message
  Write-Host $line
  Add-Content -Path $logPath -Value $line
}

function Format-Json {
  param(
    $Value
  )

  if ($null -eq $Value) {
    return "null"
  }

  if ($Value -is [string]) {
    return $Value
  }

  return $Value | ConvertTo-Json -Depth 20
}

function Add-Result {
  param(
    [string]$Name,
    [string]$Status,
    $Details
  )

  $results.Add([pscustomobject]@{
      name = $Name
      status = $Status
      details = $Details
    })
}

function As-Array {
  param(
    $Value
  )

  if ($null -eq $Value) {
    return @()
  }

  if ($Value -is [System.Array]) {
    return $Value
  }

  return ,$Value
}

function Get-ItemCount {
  param(
    $Value
  )

  if ($null -eq $Value) {
    return 0
  }

  if ($Value -is [System.Array]) {
    return $Value.Count
  }

  return 1
}

function Get-FirstItem {
  param(
    $Value
  )

  if ($null -eq $Value) {
    return $null
  }

  if ($Value -is [System.Array]) {
    return $Value[0]
  }

  return $Value
}

function Get-ErrorDetail {
  param(
    [System.Management.Automation.ErrorRecord]$ErrorRecord
  )

  $detail = [ordered]@{
    message = $ErrorRecord.Exception.Message
  }

  $response = $ErrorRecord.Exception.Response
  if ($null -ne $response) {
    try {
      $detail.statusCode = [int]$response.StatusCode
    } catch {
    }

    try {
      $stream = $response.GetResponseStream()
      if ($null -ne $stream) {
        $reader = New-Object System.IO.StreamReader($stream)
        $body = $reader.ReadToEnd()
        if ($body) {
          $detail.responseBody = $body
        }
      }
    } catch {
    }
  }

  return [pscustomobject]$detail
}

function Invoke-JsonRequest {
  param(
    [string]$Method,
    [string]$Uri,
    $Body = $null,
    [string]$Name = $Uri,
    [switch]$SuppressFailureResult
  )

  Write-Log "HTTP $Method $Uri"
  if ($null -ne $Body) {
    Write-Log "Request body: $(Format-Json $Body)"
  }

  try {
    if ($null -ne $Body) {
      $response = Invoke-RestMethod -Method $Method -Uri $Uri -ContentType "application/json" -Body (ConvertTo-Json $Body -Depth 20)
    } else {
      $response = Invoke-RestMethod -Method $Method -Uri $Uri
    }

    Write-Log "Response: $(Format-Json $response)"
    return $response
  } catch {
    $detail = Get-ErrorDetail $_
    Write-Log "Request failed: $(Format-Json $detail)"
    if (-not $SuppressFailureResult) {
      Add-Result -Name $Name -Status "FAILED" -Details $detail
    }
    throw
  }
}

function Assert-True {
  param(
    [bool]$Condition,
    [string]$Message
  )

  if (-not $Condition) {
    throw $Message
  }
}

function Run-Step {
  param(
    [string]$Name,
    [scriptblock]$Action
  )

  Write-Log "=== START $Name ==="
  try {
    $stepResult = & $Action
    Add-Result -Name $Name -Status "PASSED" -Details $stepResult
    Write-Log "=== PASS $Name ==="
    return $stepResult
  } catch {
    $detail = if ($_.Exception -and $_.Exception.Message) { $_.Exception.Message } else { "$_" }
    Add-Result -Name $Name -Status "FAILED" -Details $detail
    Write-Log "=== FAIL $Name === $detail"
    return $null
  }
}

function New-BookingStation {
  param(
    [string]$Name,
    [string]$OwnerId,
    [string]$ConnectorType,
    [double]$Latitude,
    [double]$Longitude,
<<<<<<< HEAD
    [int]$PowerCapacityKw = 50,
    [string]$StationId = $null
  )

  $body = @{
=======
    [int]$PowerCapacityKw = 50
  )

  return Invoke-JsonRequest -Method "POST" -Uri "$bookingBase/stations" -Name "Create booking station $Name" -Body @{
>>>>>>> 89f015c (End to End test booking Flows)
    name = $Name
    powerCapacityKw = $PowerCapacityKw
    connectorType = $ConnectorType
    operationalStatus = "ACTIVE"
    ownerId = $OwnerId
    location = @{
      address = "$Name address"
      latitude = $Latitude
      longitude = $Longitude
    }
  }
<<<<<<< HEAD

  if ($StationId) {
    $body._id = $StationId
  }

  return Invoke-JsonRequest -Method "POST" -Uri "$bookingBase/stations" -Name "Create booking station $Name" -Body $body
=======
>>>>>>> 89f015c (End to End test booking Flows)
}

function New-BookingSlot {
  param(
    [string]$StationId,
    [datetime]$StartTime,
    [datetime]$EndTime,
    [double]$OfferedPrice,
    [string]$OfferId = $null
  )

  if (-not $OfferId) {
    throw "OfferId is required because availability is managed by Offer Management Service"
  }

  $body = @{
    offerId = $OfferId
  }

  if ($StartTime) { $body.startTime = $StartTime.ToString("o") }
  if ($EndTime) { $body.endTime = $EndTime.ToString("o") }
  if ($OfferedPrice) { $body.offeredPrice = $OfferedPrice }

  return Invoke-JsonRequest -Method "POST" -Uri "$bookingBase/stations/$StationId/slots" -Name "Create slot for station $StationId" -Body $body
}

function New-Booking {
  param(
    [string]$SlotId,
    [string]$UserId,
    [string]$OfferId = $null
  )

  $body = @{
    slotId = $SlotId
    userId = $UserId
  }

  if ($OfferId) {
    $body.offerId = $OfferId
  }

  return Invoke-JsonRequest -Method "POST" -Uri "$bookingBase/bookings" -Name "Create booking for slot $SlotId" -Body $body
}

function Get-Booking {
  param(
    [string]$BookingId
  )

  return Invoke-JsonRequest -Method "GET" -Uri "$bookingBase/bookings/$BookingId" -Name "Get booking $BookingId"
}

function Confirm-Booking {
  param(
    [string]$BookingId
  )

  return Invoke-JsonRequest -Method "PUT" -Uri "$bookingBase/bookings/$BookingId/confirm" -Name "Confirm booking $BookingId"
}

function Cancel-Booking {
  param(
    [string]$BookingId
  )

  return Invoke-JsonRequest -Method "PUT" -Uri "$bookingBase/bookings/$BookingId/cancel" -Name "Cancel booking $BookingId"
}

function New-Payment {
  param(
    [string]$UserId,
    [string]$BookingId,
    [double]$Amount,
    [string]$PaymentMethod = "CARD"
  )

  return Invoke-JsonRequest -Method "POST" -Uri "$paymentBase/payments" -Name "Create payment for booking $BookingId" -Body @{
    userId = $UserId
    bookingId = $BookingId
    amount = $Amount
    paymentMethod = $PaymentMethod
  }
}

function New-ChargingStationServiceStation {
  param(
    [string]$Name,
    [string]$OwnerId,
    [string]$ConnectorType,
    [double]$Latitude,
    [double]$Longitude
  )

  return Invoke-JsonRequest -Method "POST" -Uri "$stationSvcBase/stations" -Name "Create charging-station-service station $Name" -Body @{
    ownerId = $OwnerId
    name = $Name
    location = @{
      address = "$Name address"
      lat = $Latitude
      lng = $Longitude
    }
    connectorType = $ConnectorType
    operationalStatus = "AVAILABLE"
  }
}

function Convert-ToStationServiceConnectorType {
  param(
    [string]$ConnectorType
  )

  if ($ConnectorType -eq "TYPE2") {
    return "Type_2"
  }
  if ($ConnectorType -eq "CHADEMO") {
    return "CHAdeMO"
  }
  return $ConnectorType
}

function New-Offer {
  param(
    [string]$StationId,
    [string]$OwnerId,
    [datetime]$StartTime,
    [datetime]$EndTime,
    [double]$Amount
  )

  return Invoke-JsonRequest -Method "POST" -Uri "$offerBase/offers" -Name "Create offer for station $StationId" -Body @{
    stationId = $StationId
    ownerId = $OwnerId
    startTime = $StartTime.ToString("o")
    endTime = $EndTime.ToString("o")
    price = @{
      amount = $Amount
      currency = "EUR"
    }
  }
}

function New-OfferBackedAvailability {
  param(
    [string]$Name,
    [string]$OwnerId,
    [string]$ConnectorType,
    [double]$Latitude,
    [double]$Longitude,
    [int]$PowerCapacityKw,
    [datetime]$StartTime,
    [datetime]$EndTime,
    [double]$Amount
  )

  $sourceStation = New-ChargingStationServiceStation `
    -Name "$Name Source" `
    -OwnerId $OwnerId `
    -ConnectorType (Convert-ToStationServiceConnectorType -ConnectorType $ConnectorType) `
    -Latitude $Latitude `
    -Longitude $Longitude

  $bookingStation = New-BookingStation `
    -Name $Name `
    -OwnerId $OwnerId `
    -ConnectorType $ConnectorType `
    -Latitude $Latitude `
    -Longitude $Longitude `
    -PowerCapacityKw $PowerCapacityKw `
    -StationId $sourceStation._id

  $offer = New-Offer `
    -StationId $sourceStation._id `
    -OwnerId $OwnerId `
    -StartTime $StartTime `
    -EndTime $EndTime `
    -Amount $Amount

  $slot = New-BookingSlot `
    -StationId $bookingStation._id `
    -StartTime $StartTime `
    -EndTime $EndTime `
    -OfferedPrice $Amount `
    -OfferId $offer._id

  return [pscustomobject]@{
    sourceStation = $sourceStation
    bookingStation = $bookingStation
    offer = $offer
    slot = $slot
  }
}

function Get-Offer {
  param(
    [string]$OfferId
  )

  return Invoke-JsonRequest -Method "GET" -Uri "$offerBase/offers/$OfferId" -Name "Get offer $OfferId"
}

function Get-SessionByBooking {
  param(
    [string]$BookingId
  )

  return Invoke-JsonRequest -Method "GET" -Uri "$sessionBase/sessions/booking/$BookingId" -Name "Get session by booking $BookingId"
}

function Get-StationStats {
  param(
    [string]$StationId
  )

  return Invoke-JsonRequest -Method "GET" -Uri "$statsBase/statistics/station/$StationId" -Name "Get stats for station $StationId"
}

function Get-Availability {
  param(
    [datetime]$From,
    [datetime]$To,
    [string]$ConnectorType,
    [double]$Latitude,
    [double]$Longitude,
    [double]$RadiusKm
  )

  $uri = "{0}/stations/search?from={1}&to={2}&connectorType={3}&latitude={4}&longitude={5}&radiusKm={6}" -f `
    $bookingBase, `
    [uri]::EscapeDataString($From.ToString("o")), `
    [uri]::EscapeDataString($To.ToString("o")), `
    [uri]::EscapeDataString($ConnectorType), `
    $Latitude, `
    $Longitude, `
    $RadiusKm

  return Invoke-JsonRequest -Method "GET" -Uri $uri -Name "Search availability"
}

function Get-BookingList {
  param(
    [string]$Query
  )

  return Invoke-JsonRequest -Method "GET" -Uri "$bookingBase/bookings?$Query" -Name "List bookings $Query"
}

Write-Log "Booking flow test run started"
Write-Log "Log file: $logPath"
Write-Log "JSON summary: $jsonPath"

Run-Step -Name "Health checks" -Action {
  $bookingHealth = Invoke-JsonRequest -Method "GET" -Uri "http://localhost:3005/" -Name "Booking service health"
  $sessionHealth = Invoke-JsonRequest -Method "GET" -Uri "http://localhost:3007/health" -Name "Charging session health"
  $statsHealth = Invoke-JsonRequest -Method "GET" -Uri "http://localhost:3006/health" -Name "Statistics health"
  $offerHealth = Invoke-JsonRequest -Method "GET" -Uri "http://localhost:5003/health" -Name "Offer service health"
  $stationHealth = Invoke-JsonRequest -Method "GET" -Uri "http://localhost:5002/health" -Name "Charging station health"

  Assert-True ($bookingHealth.success -eq $true) "Booking service health check failed"
  Assert-True ($sessionHealth.success -eq $true) "Charging session health check failed"
  Assert-True ($statsHealth.success -eq $true) "Statistics health check failed"
  Assert-True ($offerHealth.status -eq "OK") "Offer service health check failed"
  Assert-True ($stationHealth.status -eq "OK") "Charging station health check failed"

  return @{
    booking = $bookingHealth
    chargingSession = $sessionHealth
    statistics = $statsHealth
    offer = $offerHealth
    chargingStation = $stationHealth
  }
}

$paymentFlow = Run-Step -Name "Payment confirm flow" -Action {
  $from = (Get-Date).AddHours(1)
  $to = (Get-Date).AddHours(2)
  $availabilitySetup = New-OfferBackedAvailability -Name "Payment Flow Station" -OwnerId "650000000000000000000001" -ConnectorType "CCS" -Latitude 52.52 -Longitude 13.405 -PowerCapacityKw 50 -StartTime $from -EndTime $to -Amount 20
  $station = $availabilitySetup.bookingStation
  $slot = $availabilitySetup.slot
  $availability = Get-Availability -From $from -To $to -ConnectorType "CCS" -Latitude 52.52 -Longitude 13.405 -RadiusKm 10
  $booking = New-Booking -SlotId $slot._id -UserId "650000000000000000000002"
  $payment = New-Payment -UserId "650000000000000000000002" -BookingId $booking._id -Amount 20
  $confirmedBooking = Get-Booking -BookingId $booking._id
  $session = Get-SessionByBooking -BookingId $booking._id
  $stats = Get-StationStats -StationId $station._id

  $availabilityCount = Get-ItemCount $availability

  Assert-True ($availabilityCount -ge 1) "Availability search returned no slots"
  Assert-True ($booking.bookingStatus -eq "PENDING_PAYMENT") "Booking should start as PENDING_PAYMENT"
  Assert-True ($confirmedBooking.bookingStatus -eq "CONFIRMED") "Booking should be CONFIRMED after payment"
  Assert-True (-not [string]::IsNullOrWhiteSpace($confirmedBooking.chargingSessionId)) "Confirmed booking should contain chargingSessionId"
  Assert-True ($session.success -eq $true) "Charging session lookup failed"
  Assert-True ($stats.success -eq $true) "Statistics lookup failed"
  Assert-True ($stats.data.totalBookings -ge 1) "Statistics did not count the confirmed booking"

  return @{
    stationId = $station._id
    slotId = $slot._id
    bookingId = $booking._id
    paymentId = $payment._id
    chargingSessionId = $confirmedBooking.chargingSessionId
    stats = $stats.data
    availabilityCount = $availabilityCount
  }
}

Run-Step -Name "Booking list queries" -Action {
  Assert-True ($null -ne $paymentFlow) "Payment flow data is required"

  $byStation = Get-BookingList -Query "stationId=$($paymentFlow.stationId)"
  $byStatus = Get-BookingList -Query "status=CONFIRMED"
  $byUser = Get-BookingList -Query "userId=650000000000000000000002"

  $byStationCount = Get-ItemCount $byStation
  $byStatusCount = Get-ItemCount $byStatus
  $byUserCount = Get-ItemCount $byUser

  Assert-True ($byStationCount -ge 1) "Station query returned no bookings"
  Assert-True ($byStatusCount -ge 1) "Status query returned no bookings"
  Assert-True ($byUserCount -ge 1) "User query returned no bookings"

  return @{
    byStationCount = $byStationCount
    byStatusCount = $byStatusCount
    byUserCount = $byUserCount
  }
}

Run-Step -Name "Direct confirm flow" -Action {
  $from = (Get-Date).AddHours(3)
  $to = (Get-Date).AddHours(4)
  $availabilitySetup = New-OfferBackedAvailability -Name "Direct Confirm Station" -OwnerId "650000000000000000000003" -ConnectorType "TYPE2" -Latitude 53.55 -Longitude 10.0 -PowerCapacityKw 22 -StartTime $from -EndTime $to -Amount 15
  $station = $availabilitySetup.bookingStation
  $slot = $availabilitySetup.slot
  $booking = New-Booking -SlotId $slot._id -UserId "650000000000000000000004"
  $confirmed = Confirm-Booking -BookingId $booking._id
  $session = Get-SessionByBooking -BookingId $booking._id

  Assert-True ($booking.bookingStatus -eq "PENDING_PAYMENT") "Booking should start as PENDING_PAYMENT"
  Assert-True ($confirmed.bookingStatus -eq "CONFIRMED") "Direct confirm should mark booking as CONFIRMED"
  Assert-True ($session.success -eq $true) "Charging session should exist after confirm"

  return @{
    stationId = $station._id
    slotId = $slot._id
    bookingId = $booking._id
    chargingSessionId = $confirmed.chargingSessionId
  }
}

Run-Step -Name "Cancel flow" -Action {
  $from = (Get-Date).AddHours(5)
  $to = (Get-Date).AddHours(6)
  $availabilitySetup = New-OfferBackedAvailability -Name "Cancel Flow Station" -OwnerId "650000000000000000000005" -ConnectorType "TYPE2" -Latitude 48.13 -Longitude 11.58 -PowerCapacityKw 11 -StartTime $from -EndTime $to -Amount 18
  $station = $availabilitySetup.bookingStation
  $slot = $availabilitySetup.slot
  $booking = New-Booking -SlotId $slot._id -UserId "650000000000000000000006"
  $cancelled = Cancel-Booking -BookingId $booking._id
  $releasedOffer = Get-Offer -OfferId $availabilitySetup.offer._id

  Assert-True ($cancelled.bookingStatus -eq "CANCELLED") "Booking should be CANCELLED"
  Assert-True ($releasedOffer.status -eq "AVAILABLE") "Cancelled booking should release the held offer"

  return @{
    stationId = $station._id
    slotId = $slot._id
    bookingId = $booking._id
    offerStatusAfterCancel = $releasedOffer.status
  }
}

Run-Step -Name "Duplicate booking protection" -Action {
  $from = (Get-Date).AddHours(7)
  $to = (Get-Date).AddHours(8)
  $availabilitySetup = New-OfferBackedAvailability -Name "Duplicate Flow Station" -OwnerId "650000000000000000000007" -ConnectorType "CCS" -Latitude 50.94 -Longitude 6.96 -PowerCapacityKw 43 -StartTime $from -EndTime $to -Amount 25
  $station = $availabilitySetup.bookingStation
  $slot = $availabilitySetup.slot
  $firstBooking = New-Booking -SlotId $slot._id -UserId "650000000000000000000008"

  $failure = $null
  try {
    Invoke-JsonRequest -Method "POST" -Uri "$bookingBase/bookings" -Name "Expected duplicate booking rejection" -SuppressFailureResult -Body @{
      slotId = $slot._id
      userId = "650000000000000000000009"
    } | Out-Null
  } catch {
    $failure = Get-ErrorDetail $_
  }

  Assert-True ($firstBooking.bookingStatus -eq "PENDING_PAYMENT") "First booking should succeed"
  Assert-True ($null -ne $failure) "Second booking should fail"

  return @{
    stationId = $station._id
    slotId = $slot._id
    firstBookingId = $firstBooking._id
    secondBookingFailure = $failure
  }
}

Run-Step -Name "Offer hold and confirm flow" -Action {
  $ownerId = "650000000000000000000010"
  $stationSvcStation = New-ChargingStationServiceStation -Name "Offer Source Station" -OwnerId $ownerId -ConnectorType "CCS" -Latitude 50.11 -Longitude 8.68
  $offerStart = (Get-Date).AddHours(9)
  $offerEnd = (Get-Date).AddHours(10)
  $offer = New-Offer -StationId $stationSvcStation._id -OwnerId $ownerId -StartTime $offerStart -EndTime $offerEnd -Amount 30

<<<<<<< HEAD
  $bookingStation = New-BookingStation -Name "Offer Booking Station" -OwnerId $ownerId -ConnectorType "CCS" -Latitude 50.11 -Longitude 8.68 -PowerCapacityKw 120 -StationId $stationSvcStation._id
=======
  $bookingStation = New-BookingStation -Name "Offer Booking Station" -OwnerId $ownerId -ConnectorType "CCS" -Latitude 50.11 -Longitude 8.68 -PowerCapacityKw 120
>>>>>>> 89f015c (End to End test booking Flows)
  $slot = New-BookingSlot -StationId $bookingStation._id -StartTime $offerStart -EndTime $offerEnd -OfferedPrice 30 -OfferId $offer._id
  $booking = New-Booking -SlotId $slot._id -UserId "650000000000000000000011"
  $heldOffer = Get-Offer -OfferId $offer._id
  $confirmedBooking = Confirm-Booking -BookingId $booking._id
  $bookedOffer = Get-Offer -OfferId $offer._id

  Assert-True ($booking.offerId -eq $offer._id) "Booking should reference the offer"
  Assert-True ($heldOffer.status -eq "HELD") "Offer should be HELD after booking creation"
  Assert-True ($confirmedBooking.bookingStatus -eq "CONFIRMED") "Booking should confirm successfully"
  Assert-True ($bookedOffer.status -eq "BOOKED") "Offer should be BOOKED after confirmation"

  return @{
    sourceStationId = $stationSvcStation._id
    bookingStationId = $bookingStation._id
    offerId = $offer._id
    bookingId = $booking._id
    heldStatus = $heldOffer.status
    bookedStatus = $bookedOffer.status
  }
}

Run-Step -Name "Offer hold and cancel release flow" -Action {
  $ownerId = "650000000000000000000012"
  $stationSvcStation = New-ChargingStationServiceStation -Name "Offer Cancel Source Station" -OwnerId $ownerId -ConnectorType "CCS" -Latitude 51.22 -Longitude 6.78
  $offerStart = (Get-Date).AddHours(11)
  $offerEnd = (Get-Date).AddHours(12)
  $offer = New-Offer -StationId $stationSvcStation._id -OwnerId $ownerId -StartTime $offerStart -EndTime $offerEnd -Amount 35

  $bookingStation = New-BookingStation -Name "Offer Cancel Booking Station" -OwnerId $ownerId -ConnectorType "CCS" -Latitude 51.22 -Longitude 6.78 -PowerCapacityKw 100
  $slot = New-BookingSlot -StationId $bookingStation._id -StartTime $offerStart -EndTime $offerEnd -OfferedPrice 35 -OfferId $offer._id
  $booking = New-Booking -SlotId $slot._id -UserId "650000000000000000000013"
  $heldOffer = Get-Offer -OfferId $offer._id
  $cancelledBooking = Cancel-Booking -BookingId $booking._id
  $releasedOffer = Get-Offer -OfferId $offer._id

  Assert-True ($heldOffer.status -eq "HELD") "Offer should be HELD after booking creation"
  Assert-True ($cancelledBooking.bookingStatus -eq "CANCELLED") "Booking should cancel successfully"
  Assert-True ($releasedOffer.status -eq "AVAILABLE") "Offer should return to AVAILABLE after cancellation"

  return @{
    sourceStationId = $stationSvcStation._id
    bookingStationId = $bookingStation._id
    offerId = $offer._id
    bookingId = $booking._id
    heldStatus = $heldOffer.status
    releasedStatus = $releasedOffer.status
  }
}

$summary = [pscustomobject]@{
  generatedAt = (Get-Date).ToString("o")
  logPath = $logPath
  jsonPath = $jsonPath
  totalSteps = $results.Count
  passedSteps = ($results | Where-Object { $_.status -eq "PASSED" }).Count
  failedSteps = ($results | Where-Object { $_.status -eq "FAILED" }).Count
  results = $results
}

$summary | ConvertTo-Json -Depth 20 | Set-Content -Path $jsonPath

Write-Log "Test run complete"
Write-Log "Passed: $($summary.passedSteps)"
Write-Log "Failed: $($summary.failedSteps)"
Write-Log "Summary JSON saved to $jsonPath"

if ($summary.failedSteps -gt 0) {
  exit 1
}

exit 0
