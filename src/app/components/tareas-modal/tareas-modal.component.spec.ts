import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { TareasModalComponent } from './tareas-modal.component';

describe('TareasModalComponent', () => {
  let component: TareasModalComponent;
  let fixture: ComponentFixture<TareasModalComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [TareasModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TareasModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
