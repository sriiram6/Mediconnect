import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { Appointment } from 'src/app/models/appointment';
import { Prescription } from 'src/app/models/prescription';
import { DoctorService } from 'src/app/services/doctor.service';
import { UserService } from 'src/app/services/user.service';

@Component({
  selector: 'app-addprescription',
  templateUrl: './addprescription.component.html',
  styleUrls: ['./addprescription.component.css']
})
export class AddprescriptionComponent implements OnInit
{
  currRole = '';
  loggedUser = '';
  message = '';
  isSubmitted = false;
  isError = false;
  submittedFor = '';
  prescriptionobj = new Prescription();
  appointment : Observable<Appointment[]> | undefined;

  private randomGenders = ['Male', 'Female', 'Others'];
  private randomDiseases = [
    'Hypertension',
    'Type 2 Diabetes',
    'Common Cold',
    'Gastroenteritis',
    'Migraine',
    'Allergic Rhinitis',
    'Acidity (GERD)'
  ];
  private randomMedicines = [
    'Paracetamol',
    'Cetirizine',
    'Amoxicillin',
    'Metformin',
    'Amlodipine',
    'Omeprazole',
    'Ibuprofen',
    'Loratadine'
  ];


  constructor(private _service : DoctorService, private _router: Router, private userService : UserService) { }

  ngOnInit(): void
  {
    this.loggedUser = (localStorage.getItem('loggedUser') || '').replace(/"/g, '');
    this.currRole = (localStorage.getItem('ROLE') || '').replace(/"/g, '');

    this.appointment = this._service.getPatientListByDoctorEmail(this.loggedUser);

    // Prefill doctor name from profile
    this._service.getProfileDetails(this.loggedUser).subscribe((data: any[]) => {
      if (data && data.length > 0) {
        this.prescriptionobj.doctorname = data[0].doctorname || '';
      }
    });
  }

  private pickRandom<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /**
   * Fills the form with a randomized (but valid) prescription for the selected patient.
   */
  fillRandomPrescription() {
    const currentPatient = (this.prescriptionobj.patientname || '').trim();

    if (!currentPatient) {
      this.message = 'Please select a patient from the dropdown before generating a prescription.';
      this.isError = true;
      this.isSubmitted = false;
      return;
    }

    // Ensure doctor name is present (prefilled on init, but re-fetch to be safe)
    if (!(this.prescriptionobj.doctorname || '').trim()) {
      this._service.getProfileDetails(this.loggedUser).subscribe((data: any[]) => {
        if (data && data.length > 0) this.prescriptionobj.doctorname = data[0].doctorname || '';
        this.fillRandomPrescriptionInternal();
      });
    } else {
      this.fillRandomPrescriptionInternal();
    }
  }

  private fillRandomPrescriptionInternal() {
    // Minimal required fields for backend/UI validation
    this.prescriptionobj.disease = this.pickRandom(this.randomDiseases);
    this.prescriptionobj.gender = this.pickRandom(this.randomGenders);
    this.prescriptionobj.age = String(Math.floor(18 + Math.random() * 60));

    const medicine = this.pickRandom(this.randomMedicines);
    const dosageMg = Math.floor(250 + Math.random() * 750);
    const frequency = this.pickRandom(['Once daily', 'Twice daily', 'Thrice daily']);
    const duration = this.pickRandom(['5 days', '7 days', '10 days', '14 days']);
    const advice = this.pickRandom([
      'Drink plenty of fluids and rest well.',
      'Take after meals to avoid gastric discomfort.',
      'Avoid alcohol and maintain a balanced diet.',
      'Follow up if symptoms persist or worsen.'
    ]);

    this.prescriptionobj.prescription = `${medicine} ${dosageMg}mg - ${frequency}. Continue for ${duration}. ${advice}`;

    this.message = '';
    this.isError = false;
  }

  addPrescription()
  {
    this._service.addPrescriptions(this.prescriptionobj).subscribe(
      data => {
        this.submittedFor = this.prescriptionobj.patientname;
        this.isSubmitted = true;
        this.isError = false;
        this.message = 'Prescription added successfully for ' + this.submittedFor;
        setTimeout(() => { this._router.navigate(['/doctordashboard']); }, 6000);
      },
      error => {
        this.isError = true;
        this.isSubmitted = true;
        this.message = 'Failed to add prescription. Please try again.';
        console.log(error.error);
      }
    );
  }



  addAnother() {
    this.isSubmitted = false;
    this.isError = false;
    this.message = '';
    this.prescriptionobj = new Prescription();
    this._service.getProfileDetails(this.loggedUser).subscribe((data: any[]) => {
      if (data && data.length > 0) this.prescriptionobj.doctorname = data[0].doctorname || '';
    });
  }
}
