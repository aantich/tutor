import React from 'react';
import { Navbar, Nav, Container, NavDropdown } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';

export const AppNavbar: React.FC = () => {
  const navigate = useNavigate();
  const user = useTracker(() => Meteor.user());

  const handleLogout = () => {
    Meteor.logout(() => navigate('/login'));
  };

  const email = user?.emails?.[0]?.address || 'User';

  return (
    <Navbar bg="primary" variant="dark" expand="md" sticky="top">
      <Container fluid>
        <Navbar.Brand
          onClick={() => navigate('/dashboard')}
          style={{ cursor: 'pointer' }}
        >
          <span className="brand-icon">&#127891;</span>
          LinguaAI
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="main-nav" />
        <Navbar.Collapse id="main-nav">
          <Nav className="me-auto">
            <Nav.Link onClick={() => navigate('/dashboard')}>Dashboard</Nav.Link>
            <Nav.Link onClick={() => navigate('/select-language')}>New Session</Nav.Link>
          </Nav>
          <Nav>
            <NavDropdown title={email} id="user-dropdown" align="end">
              <NavDropdown.Item onClick={handleLogout}>Sign Out</NavDropdown.Item>
            </NavDropdown>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};
